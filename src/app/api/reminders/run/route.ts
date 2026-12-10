import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { runScheduledReminders } from "../../../../modules/notifications/reminder.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

// POST /api/reminders/run
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const providedSecret = request.headers.get("x-cron-secret")?.trim();

    let ownerId: string | undefined;
    if (!cronSecret || providedSecret !== cronSecret) {
      const ctx = await requireAuthContext(request);
      if (ctx.role !== "owner" && ctx.role !== "manager") {
        return errorResponse(
          new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc hệ thống cron mới có quyền chạy nhắc nợ.", []),
        );
      }
      ownerId = ctx.role === "owner" ? ctx.userId : undefined;
    }

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const summary = await runScheduledReminders({
      ownerId,
      overdueDaysThreshold:
        body?.overdueDaysThreshold !== undefined ? Number(body.overdueDaysThreshold) : undefined,
      contractExpiryDaysThreshold:
        body?.contractExpiryDaysThreshold !== undefined
          ? Number(body.contractExpiryDaysThreshold)
          : undefined,
    });

    return successResponse({ summary });
  } catch (error) {
    return errorResponse(error);
  }
}
