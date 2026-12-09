import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { createNotification } from "../../../../modules/notifications/notification.service";
import { sendWebPushToUser } from "../../../../modules/notifications/push.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

// POST /api/push/test
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    await createNotification({
      userId: ctx.userId,
      title: "Kiểm tra Push Notification HManagers",
      message: "Thông báo đẩy hoạt động bình thường cho hóa đơn mới và cập nhật sửa chữa.",
      type: "system",
      link: ctx.role === "tenant" ? "/" : "/invoices",
    });

    const pushResult = await sendWebPushToUser(ctx.userId, {
      title: "HManagers — Hóa đơn / Bảo trì mẫu",
      body: "Bạn đã kết nối Web Push thành công!",
      url: ctx.role === "tenant" ? "/" : "/invoices",
      type: "invoice",
    });

    return successResponse({ ok: true, ...pushResult });
  } catch (error) {
    return errorResponse(error);
  }
}
