import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  removePushSubscription,
  savePushSubscription,
  type PushSubscriptionInput,
} from "../../../../modules/notifications/push.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const SubscribePushSchema = z
  .object({
    endpoint: z.string().trim().min(1, "Thiếu endpoint đăng ký Web Push.").optional(),
    keys: z
      .object({
        p256dh: z.string().optional(),
        auth: z.string().optional(),
      })
      .optional(),
  })
  .passthrough();

const UnsubscribePushSchema = z.object({
  endpoint: z.string().trim().min(1, "Thiếu endpoint để hủy đăng ký."),
});

// POST /api/push/subscribe
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const body = await parseJsonBody(
      request,
      SubscribePushSchema,
      "Dữ liệu đăng ký không hợp lệ.",
    );

    const saved = await savePushSubscription(
      ctx.userId,
      body as unknown as PushSubscriptionInput,
      request.headers.get("user-agent"),
    );

    return successResponse({ subscribed: true, id: saved.id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

// DELETE /api/push/subscribe
export async function DELETE(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const body = await parseJsonBody(
      request,
      UnsubscribePushSchema,
      "Thiếu endpoint để hủy đăng ký.",
    );

    await removePushSubscription(ctx.userId, body.endpoint);
    return successResponse({ unsubscribed: true });
  } catch (error) {
    return errorResponse(error);
  }
}
