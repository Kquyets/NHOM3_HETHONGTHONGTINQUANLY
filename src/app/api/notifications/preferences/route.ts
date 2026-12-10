import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  getNotificationChannelPreferences,
  upsertNotificationChannelPreferences,
} from "../../../../modules/notifications/reminder.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const NotificationPreferencesSchema = z.object({
  emailEnabled: z.boolean().optional(),
  zaloEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  zaloPhone: z.string().nullable().optional(),
  overdueDaysThreshold: z.coerce.number().int().min(1).max(365).optional(),
  contractExpiryDaysThreshold: z.coerce.number().int().min(1).max(365).optional(),
});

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
    const body = await parseJsonBody(
      request,
      NotificationPreferencesSchema,
      "Dữ liệu cấu hình không hợp lệ.",
    );

    const preferences = await upsertNotificationChannelPreferences(ctx.userId, body);

    return successResponse({ preferences });
  } catch (error) {
    return errorResponse(error);
  }
}
