import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  getNotificationChannelPreferences,
  upsertNotificationChannelPreferences,
} from "../../../../modules/notifications/reminder.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

// GET /api/notifications/preferences
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const preferences = await getNotificationChannelPreferences(ctx.userId);
    return successResponse({ preferences });
  } catch (error) {
    return errorResponse(error);
  }
}

// PUT /api/notifications/preferences
export async function PUT(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Dữ liệu cấu hình không hợp lệ."));
    }

    const preferences = await upsertNotificationChannelPreferences(ctx.userId, {
      emailEnabled: typeof body.emailEnabled === "boolean" ? body.emailEnabled : undefined,
      zaloEnabled: typeof body.zaloEnabled === "boolean" ? body.zaloEnabled : undefined,
      inAppEnabled: typeof body.inAppEnabled === "boolean" ? body.inAppEnabled : undefined,
      zaloPhone:
        body.zaloPhone === null
          ? null
          : typeof body.zaloPhone === "string"
            ? body.zaloPhone
            : undefined,
      overdueDaysThreshold:
        body.overdueDaysThreshold !== undefined ? Number(body.overdueDaysThreshold) : undefined,
      contractExpiryDaysThreshold:
        body.contractExpiryDaysThreshold !== undefined
          ? Number(body.contractExpiryDaysThreshold)
          : undefined,
    });

    return successResponse({ preferences });
  } catch (error) {
    return errorResponse(error);
  }
}
