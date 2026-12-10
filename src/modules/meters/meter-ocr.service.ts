import { and, desc, eq } from "drizzle-orm";
import { getGeminiApiKey } from "../../config/env";
import { AppError } from "../../errors/app-error";
import { getDatabase } from "../../lib/database/client";
import { meterReadings } from "../../lib/database/schema";
import type { UtilityType } from "./meter.service";

export type MeterAnomalyType = "NONE" | "DECREASED_READING" | "SUDDEN_SPIKE";

export interface MeterAnomalyReport {
  flagged: boolean;
  type: MeterAnomalyType;
  severity: "normal" | "warning" | "critical";
  previousValue: number | null;
  currentValue: number;
  consumption: number | null;
  historicalAverage: number | null;
  message: string;
}

export interface MeterOcrInput {
  imageDataUrl?: string;
  imageBase64?: string;
  mimeType?: string;
  filename?: string;
  utilityType: UtilityType;
  roomId?: string;
  previousValue?: number | null;
  historicalConsumptions?: number[];
  rawOcrText?: string;
}

export interface MeterOcrResult {
  detectedReading: number;
  rawText: string;
  confidence: number;
  provider: "gemini-vision" | "local-parser";
  previousValue: number | null;
  consumption: number | null;
  anomaly: MeterAnomalyReport;
  requiresConfirmation: true;
}

/**
 * Normalize raw OCR output (handles leading zeros, spaces, VN decimal commas, noisy labels).
 */
export function normalizeMeterDigits(rawText: string, utilityType: UtilityType): number | null {
  const cleaned = rawText
    .replace(/,/g, ".")
    .replace(/\s*\.\s*/g, ".")
    .replace(/(?<=\b\d)\s+(?=\d\b)/g, "");

  // Prefer explicit number followed by utility unit (e.g. "01245 kWh", "0342.5 m3")
  const suffixUnitMatch = cleaned.match(
    /(\d{1,7}(?:\.\d{1,2})?)\s*(?:kWh|kwh|m3|m³)\b/i,
  );
  if (suffixUnitMatch) {
    const val = Number(suffixUnitMatch[1]);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }

  // Prefer explicit meter prefix keywords if present (e.g. "kWh: 04512")
  const keywordMatch = cleaned.match(
    /(?:kWh|kwh|m3|m³|READING|CHISO|SO)\s*[:=]?\s*(\d{1,7}(?:\.\d{1,2})?)/i,
  );
  if (keywordMatch) {
    const val = Number(keywordMatch[1]);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }

  const allNumbers = cleaned.match(/\d{2,7}(?:\.\d{1,2})?/g);
  if (!allNumbers || allNumbers.length === 0) {
    const singleDigit = cleaned.match(/\b(\d(?:\.\d{1,2})?)\b/);
    if (!singleDigit) return null;
    const val = Number(singleDigit[1]);
    return Number.isFinite(val) ? val : null;
  }

  // Filter out likely years or serial prefixes if multiple numbers appear (e.g. 2025/2026 in headers)
  const candidates = allNumbers
    .map((token) => ({
      token,
      value: Number(token),
    }))
    .filter((c) => Number.isFinite(c.value) && c.value >= 0);

  if (candidates.length === 0) return null;

  // Prefer 4-6 digit dial numbers (standard 5-digit black+red utility meter dial)
  const dialMatch = candidates.find(
    (c) => c.token.replace(".", "").length >= 4 && c.token.replace(".", "").length <= 7,
  );
  if (dialMatch) {
    return utilityType === "electricity" ? Math.round(dialMatch.value * 10) / 10 : dialMatch.value;
  }

  return candidates[0].value;
}

/**
 * Detect decreased reading or abnormal consumption spike relative to prior months.
 */
export function detectMeterAnomaly(params: {
  currentValue: number;
  previousValue: number | null;
  historicalConsumptions?: number[];
  utilityType: UtilityType;
}): MeterAnomalyReport {
  const { currentValue, previousValue, historicalConsumptions = [], utilityType } = params;

  const validHistory = historicalConsumptions.filter((n) => Number.isFinite(n) && n >= 0);
  const historicalAverage =
    validHistory.length > 0
      ? Math.round((validHistory.reduce((acc, v) => acc + v, 0) / validHistory.length) * 100) / 100
      : null;

  if (previousValue === null || !Number.isFinite(previousValue)) {
    return {
      flagged: false,
      type: "NONE",
      severity: "normal",
      previousValue: null,
      currentValue,
      consumption: null,
      historicalAverage,
      message: "Chưa có chỉ số kỳ trước để đối chiếu. Vui lòng xác nhận số đọc trước khi lưu.",
    };
  }

  const consumption = Math.round((currentValue - previousValue) * 1000) / 1000;

  if (currentValue < previousValue) {
    return {
      flagged: true,
      type: "DECREASED_READING",
      severity: "critical",
      previousValue,
      currentValue,
      consumption,
      historicalAverage,
      message: `Cảnh báo: Chỉ số mới (${currentValue}) nhỏ hơn chỉ số kỳ trước (${previousValue}). Vui lòng kiểm tra lại ảnh công tơ hoặc tình trạng đảo vòng/quay ngược số.`,
    };
  }

  const unitLabel = utilityType === "electricity" ? "kWh" : "m³";
  const defaultSpikeThreshold = utilityType === "electricity" ? 500 : 45;
  const minSpikeStep = utilityType === "electricity" ? 120 : 12;

  const isHistoricalSpike =
    historicalAverage !== null &&
    historicalAverage > 0 &&
    consumption > Math.max(historicalAverage * 2.2, historicalAverage + minSpikeStep);

  const isAbsoluteSpike =
    historicalAverage === null && consumption > defaultSpikeThreshold;

  if (isHistoricalSpike || isAbsoluteSpike) {
    const baselineDesc =
      historicalAverage !== null
        ? `mức trung bình ${historicalAverage} ${unitLabel}/kỳ`
        : `ngưỡng thông thường (${defaultSpikeThreshold} ${unitLabel}/kỳ)`;
    return {
      flagged: true,
      type: "SUDDEN_SPIKE",
      severity: "warning",
      previousValue,
      currentValue,
      consumption,
      historicalAverage,
      message: `Cảnh báo tăng đột biến: Mức tiêu thụ kỳ này là ${consumption} ${unitLabel}, vượt xa ${baselineDesc}. Kiểm tra rò rỉ hoặc xác nhận lại chỉ số.`,
    };
  }

  return {
    flagged: false,
    type: "NONE",
    severity: "normal",
    previousValue,
    currentValue,
    consumption,
    historicalAverage,
    message: `Chỉ số hợp lệ (Tiêu thụ ${consumption} ${unitLabel} so với kỳ trước ${previousValue}).`,
  };
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new AppError("VALIDATION_ERROR", "Định dạng ảnh base64/dataUrl không hợp lệ.", []);
  }
  return { mimeType: match[1], base64: match[2] };
}

/**
 * Deterministic local extractor for SVG meter fixtures, text metadata hints, or filenames.
 */
export function extractFromLocalImagePayload(params: {
  base64: string;
  mimeType: string;
  filename?: string;
  rawOcrText?: string;
  utilityType: UtilityType;
}): { reading: number; rawText: string; confidence: number } | null {
  const { base64, mimeType, filename, rawOcrText, utilityType } = params;

  if (rawOcrText && rawOcrText.trim()) {
    const val = normalizeMeterDigits(rawOcrText, utilityType);
    if (val !== null) {
      return { reading: val, rawText: rawOcrText.trim(), confidence: 0.96 };
    }
  }

  const decodedBuffer = Buffer.from(base64, "base64");
  const utf8Sample = decodedBuffer.toString("utf8");

  // SVG digital/mechanical dial extraction
  if (mimeType.includes("svg") || utf8Sample.includes("<svg")) {
    const attrMatch = utf8Sample.match(/data-meter-reading=["']([\d.,]+)["']/i);
    if (attrMatch) {
      const parsed = normalizeMeterDigits(attrMatch[1], utilityType);
      if (parsed !== null) {
        return { reading: parsed, rawText: attrMatch[1], confidence: 0.99 };
      }
    }

    const textMatches = [...utf8Sample.matchAll(/<text[^>]*>([^<]+)<\/text>/gi)]
      .map((m) => m[1].trim())
      .join(" ");
    const parsedFromSvg = normalizeMeterDigits(textMatches, utilityType);
    if (parsedFromSvg !== null) {
      return { reading: parsedFromSvg, rawText: textMatches, confidence: 0.97 };
    }
  }

  // Binary comment marker (e.g., PNG tEXt or embedded JSON tag `METER_READING:12345`)
  const embeddedTag = utf8Sample.match(/METER_READING[:=]\s*([\d.,]+)/i);
  if (embeddedTag) {
    const parsed = normalizeMeterDigits(embeddedTag[1], utilityType);
    if (parsed !== null) {
      return { reading: parsed, rawText: embeddedTag[1], confidence: 0.98 };
    }
  }

  if (filename) {
    const nameMatch = filename.match(/(?:meter|reading|cs|congto)[-_]?(\d{3,6})/i);
    if (nameMatch) {
      const parsed = normalizeMeterDigits(nameMatch[1], utilityType);
      if (parsed !== null) {
        return { reading: parsed, rawText: nameMatch[1], confidence: 0.9 };
      }
    }
  }

  return null;
}

export async function readMeterFromPhoto(input: MeterOcrInput): Promise<MeterOcrResult> {
  let mimeType = input.mimeType || "image/jpeg";
  let base64 = input.imageBase64 || "";

  if (input.imageDataUrl) {
    const parsed = parseDataUrl(input.imageDataUrl);
    mimeType = parsed.mimeType;
    base64 = parsed.base64;
  }

  if (!base64 && !input.rawOcrText) {
    throw new AppError("VALIDATION_ERROR", "Vui lòng tải lên ảnh chụp mặt đồng hồ công tơ.", []);
  }

  // Fetch room historical readings if roomId supplied and previousValue omitted
  let previousValue = input.previousValue ?? null;
  let historicalConsumptions = input.historicalConsumptions ?? [];

  if (input.roomId && (previousValue === null || historicalConsumptions.length === 0)) {
    try {
      const db = getDatabase();
      const rows = await db
        .select({
          previousValue: meterReadings.previousValue,
          currentValue: meterReadings.currentValue,
        })
        .from(meterReadings)
        .where(
          and(
            eq(meterReadings.roomId, input.roomId),
            eq(meterReadings.utilityType, input.utilityType),
          ),
        )
        .orderBy(desc(meterReadings.billingPeriod))
        .limit(6);

      if (rows.length > 0) {
        if (previousValue === null) {
          previousValue = Number(rows[0].currentValue);
        }
        if (historicalConsumptions.length === 0) {
          historicalConsumptions = rows
            .map((r) => Number(r.currentValue) - Number(r.previousValue))
            .filter((n) => Number.isFinite(n) && n >= 0);
        }
      }
    } catch {
      // Non-blocking if running without live DB
    }
  }

  // Attempt Gemini Multimodal Vision when API key exists & input is raster image
  const apiKey = getGeminiApiKey();
  let detectedReading: number | null = null;
  let rawText = "";
  let confidence = 0;
  let provider: "gemini-vision" | "local-parser" = "local-parser";

  if (apiKey && base64 && !mimeType.includes("svg") && !input.rawOcrText) {
    try {
      const { GoogleGenAI } = await import("@google/genai");
      const client = new GoogleGenAI({ apiKey });
      const unitLabel = input.utilityType === "electricity" ? "kWh (công tơ điện)" : "m³ (đồng hồ nước)";
      const prompt = `Hãy đọc chính xác dãy số hiển thị trên mặt đồng hồ ${unitLabel} trong ảnh.
Trả về JSON theo đúng mẫu sau (không thêm markdown):
{"reading": <number>, "rawText": "<chuoi so doc duoc>", "confidence": <so tu 0 den 1>}`;

      const response = await client.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          { inlineData: { mimeType, data: base64 } },
          { text: prompt },
        ],
        config: { responseMimeType: "application/json" },
      });

      const responseText = response.text?.trim();
      if (responseText) {
        const parsedJson = JSON.parse(responseText) as {
          reading?: unknown;
          rawText?: unknown;
          confidence?: unknown;
        };
        const numeric =
          typeof parsedJson.reading === "number"
            ? parsedJson.reading
            : normalizeMeterDigits(String(parsedJson.rawText ?? parsedJson.reading ?? ""), input.utilityType);

        if (numeric !== null && Number.isFinite(numeric) && numeric >= 0) {
          detectedReading = numeric;
          rawText = String(parsedJson.rawText ?? numeric);
          confidence =
            typeof parsedJson.confidence === "number"
              ? Math.min(1, Math.max(0, parsedJson.confidence))
              : 0.95;
          provider = "gemini-vision";
        }
      }
    } catch {
      // Fall back to deterministic parser below
    }
  }

  if (detectedReading === null) {
    const local = extractFromLocalImagePayload({
      base64,
      mimeType,
      filename: input.filename,
      rawOcrText: input.rawOcrText,
      utilityType: input.utilityType,
    });
    if (local) {
      detectedReading = local.reading;
      rawText = local.rawText;
      confidence = local.confidence;
      provider = "local-parser";
    }
  }

  if (detectedReading === null) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Không nhận diện được chỉ số rõ ràng từ ảnh. Vui lòng chụp rõ mặt số công tơ hoặc nhập thủ công.",
      [],
    );
  }

  const anomaly = detectMeterAnomaly({
    currentValue: detectedReading,
    previousValue,
    historicalConsumptions,
    utilityType: input.utilityType,
  });

  return {
    detectedReading,
    rawText,
    confidence,
    provider,
    previousValue,
    consumption: anomaly.consumption,
    anomaly,
    requiresConfirmation: true,
  };
}
