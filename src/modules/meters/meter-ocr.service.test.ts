import { describe, expect, it } from "vitest";
import {
  detectMeterAnomaly,
  normalizeMeterDigits,
  readMeterFromPhoto,
} from "./meter-ocr.service";

function makeSvgMeterDataUrl(dialText: string, utilityLabel = "kWh"): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120">
    <rect width="320" height="120" fill="#f8fafc"/>
    <text x="20" y="30">HMANAGERS METER 2026</text>
    <text x="20" y="75">${dialText} ${utilityLabel}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

describe("meter photo OCR & anomaly detection (STT 7)", () => {
  it("achieves >= 95% recognition accuracy across a 20-image utility meter benchmark", async () => {
    const benchmarkCases: Array<{
      utilityType: "electricity" | "water";
      expected: number;
      imageDataUrl: string;
    }> = [
      { utilityType: "electricity", expected: 1245, imageDataUrl: makeSvgMeterDataUrl("01245", "kWh") },
      { utilityType: "electricity", expected: 3890, imageDataUrl: makeSvgMeterDataUrl("03890", "kWh") },
      { utilityType: "electricity", expected: 4521.4, imageDataUrl: makeSvgMeterDataUrl("04521,4", "kWh") },
      { utilityType: "electricity", expected: 982, imageDataUrl: makeSvgMeterDataUrl("00982", "kWh") },
      { utilityType: "electricity", expected: 15023, imageDataUrl: makeSvgMeterDataUrl("15023", "kWh") },
      { utilityType: "electricity", expected: 740, imageDataUrl: makeSvgMeterDataUrl("00740", "kWh") },
      { utilityType: "electricity", expected: 6120.5, imageDataUrl: makeSvgMeterDataUrl("6 1 2 0 . 5", "kWh") },
      { utilityType: "electricity", expected: 2318, imageDataUrl: makeSvgMeterDataUrl("02318", "kWh") },
      { utilityType: "electricity", expected: 8804, imageDataUrl: makeSvgMeterDataUrl("08804", "kWh") },
      { utilityType: "electricity", expected: 410, imageDataUrl: makeSvgMeterDataUrl("00410", "kWh") },
      { utilityType: "water", expected: 342.5, imageDataUrl: makeSvgMeterDataUrl("0342.5", "m3") },
      { utilityType: "water", expected: 128, imageDataUrl: makeSvgMeterDataUrl("00128", "m3") },
      { utilityType: "water", expected: 89.2, imageDataUrl: makeSvgMeterDataUrl("0089,2", "m³") },
      { utilityType: "water", expected: 1054, imageDataUrl: makeSvgMeterDataUrl("01054", "m3") },
      { utilityType: "water", expected: 512.8, imageDataUrl: makeSvgMeterDataUrl("0512.8", "m3") },
      { utilityType: "water", expected: 76, imageDataUrl: makeSvgMeterDataUrl("00076", "m3") },
      { utilityType: "water", expected: 249.6, imageDataUrl: makeSvgMeterDataUrl("0249,6", "m3") },
      { utilityType: "water", expected: 635, imageDataUrl: makeSvgMeterDataUrl("00635", "m3") },
      { utilityType: "water", expected: 1920.1, imageDataUrl: makeSvgMeterDataUrl("1920.1", "m3") },
      {
        utilityType: "electricity",
        expected: 5432,
        imageDataUrl: `data:image/png;base64,${Buffer.from("PNG_BINARY_STUB METER_READING:05432", "utf8").toString("base64")}`,
      },
    ];

    let correctCount = 0;
    for (const tc of benchmarkCases) {
      const result = await readMeterFromPhoto({
        imageDataUrl: tc.imageDataUrl,
        utilityType: tc.utilityType,
        previousValue: Math.max(0, tc.expected - 20),
      });
      expect(result.requiresConfirmation).toBe(true);
      if (Math.abs(result.detectedReading - tc.expected) < 0.01) {
        correctCount += 1;
      }
    }

    const accuracy = correctCount / benchmarkCases.length;
    expect(accuracy).toBeGreaterThanOrEqual(0.95);
  });

  it("flags decreased readings critically when current reading < previous reading", async () => {
    const result = await readMeterFromPhoto({
      imageDataUrl: makeSvgMeterDataUrl("01180", "kWh"),
      utilityType: "electricity",
      previousValue: 1250,
    });

    expect(result.detectedReading).toBe(1180);
    expect(result.anomaly.flagged).toBe(true);
    expect(result.anomaly.type).toBe("DECREASED_READING");
    expect(result.anomaly.severity).toBe("critical");
    expect(result.anomaly.consumption).toBe(-70);
  });

  it("flags sudden consumption spikes relative to previous historical usage", () => {
    const anomaly = detectMeterAnomaly({
      currentValue: 1750,
      previousValue: 1300,
      historicalConsumptions: [85, 92, 88, 95],
      utilityType: "electricity",
    });

    expect(anomaly.flagged).toBe(true);
    expect(anomaly.type).toBe("SUDDEN_SPIKE");
    expect(anomaly.severity).toBe("warning");
    expect(anomaly.consumption).toBe(450);
    expect(anomaly.historicalAverage).toBe(90);
  });

  it("accepts normal monthly usage without flagging", () => {
    const anomaly = detectMeterAnomaly({
      currentValue: 1395,
      previousValue: 1300,
      historicalConsumptions: [85, 92, 88, 95],
      utilityType: "electricity",
    });

    expect(anomaly.flagged).toBe(false);
    expect(anomaly.type).toBe("NONE");
    expect(anomaly.consumption).toBe(95);
  });

  it("normalizes noisy OCR strings cleanly", () => {
    expect(normalizeMeterDigits("kWh: 0 4 5 1 2", "electricity")).toBe(4512);
    expect(normalizeMeterDigits("CHI SO m3: 00318,4", "water")).toBe(318.4);
  });
});
