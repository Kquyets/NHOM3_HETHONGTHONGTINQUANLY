import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  removePushSubscription,
  savePushSubscription,
  type PushSubscriptionInput,
} from "../../../../modules/notifications/push.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

// POST /api/push/subscribe
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Dữ liệu đăng ký không hợp lệ."));
    }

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
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";

    if (!endpoint) {
      return errorResponse(new AppError("VALIDATION_ERROR", "Thiếu endpoint để hủy đăng ký."));
    }

    await removePushSubscription(ctx.userId, endpoint);
    return successResponse({ unsubscribed: true });
  } catch (error) {
    return errorResponse(error);
  }
}
