import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { getDatabase } from "../../../../lib/database/client";
import { properties, rooms } from "../../../../lib/database/schema";
import {
  detectMeterAnomaly,
  readMeterFromPhoto,
} from "../../../../modules/meters/meter-ocr.service";
import type { UtilityType } from "../../../../modules/meters/meter.service";
import { createNotification } from "../../../../modules/notifications/notification.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const MeterOcrSchema = z
  .object({
    action: z.string().optional(),
    utilityType: z.enum(["electricity", "water"]).optional(),
    roomId: z.string().optional(),
    confirmedReading: z.coerce.number().optional(),
    previousValue: z.coerce.number().nullable().optional(),
    imageDataUrl: z.string().optional(),
    imageBase64: z.string().optional(),
    mimeType: z.string().optional(),
    filename: z.string().optional(),
    rawOcrText: z.string().optional(),
  })
  .passthrough();

// POST /api/meters/ocr
export async function POST(request: NextRequest): Promise<Response> {
  try {
    await requireAuthContext(request);
    const body = await parseJsonBody(request, MeterOcrSchema, "Dữ liệu gửi lên phải là JSON.");

    const utilityType: UtilityType = body.utilityType === "water" ? "water" : "electricity";
    const roomId = body.roomId?.trim() || undefined;

    if (body.action === "tenant-submit") {
      if (!roomId) {
        return errorResponse(new AppError("VALIDATION_ERROR", "Thiếu mã phòng (roomId)."));
      }
      const confirmedReading = Number(body.confirmedReading);
      const previousValue =
        body.previousValue !== null && body.previousValue !== undefined
          ? Number(body.previousValue)
          : null;

      if (!Number.isFinite(confirmedReading) || confirmedReading < 0) {
        return errorResponse(new AppError("VALIDATION_ERROR", "Chỉ số xác nhận phải >= 0."));
      }

      const anomaly = detectMeterAnomaly({
        currentValue: confirmedReading,
        previousValue,
        utilityType,
      });

      const db = getDatabase();
      const [roomInfo] = await db
        .select({
          roomNumber: rooms.roomNumber,
          ownerId: properties.ownerId,
          propertyName: properties.name,
        })
        .from(rooms)
        .innerJoin(properties, eq(properties.id, rooms.propertyId))
        .where(eq(rooms.id, roomId))
        .limit(1);

      if (roomInfo?.ownerId) {
        const typeLabel = utilityType === "electricity" ? "điện" : "nước";
        const anomalyNote = anomaly.flagged ? ` [${anomaly.message}]` : "";
        await createNotification({
          userId: roomInfo.ownerId,
          title: `Khách gửi ảnh chốt số ${typeLabel} Phòng ${roomInfo.roomNumber}`,
          message: `Khách thuê Phòng ${roomInfo.roomNumber} (${roomInfo.propertyName}) đã chụp và xác nhận chỉ số ${typeLabel} mới: ${confirmedReading}.${anomalyNote}`,
          type: "system",
          link: "/meters",
        });
      }

      return successResponse({ submitted: true, confirmedReading, anomaly });
    }

    const result = await readMeterFromPhoto({
      imageDataUrl: typeof body.imageDataUrl === "string" ? body.imageDataUrl : undefined,
      imageBase64: typeof body.imageBase64 === "string" ? body.imageBase64 : undefined,
      mimeType: typeof body.mimeType === "string" ? body.mimeType : undefined,
      filename: typeof body.filename === "string" ? body.filename : undefined,
      rawOcrText: typeof body.rawOcrText === "string" ? body.rawOcrText : undefined,
      utilityType,
      roomId,
      previousValue:
        body.previousValue !== null && body.previousValue !== undefined
          ? Number(body.previousValue)
          : undefined,
    });

    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
