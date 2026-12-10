import { type NextRequest } from "next/server";
import { z } from "zod";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { runScheduledReminders } from "../../../../modules/notifications/reminder.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

const RunRemindersSchema = z.object({
  overdueDaysThreshold: z.coerce.number().int().min(1).max(365).optional(),
  contractExpiryDaysThreshold: z.coerce.number().int().min(1).max(365).optional(),
});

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

    const rawBody = await request.json().catch(() => ({}));
    const parsed = RunRemindersSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(
        new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Tham số nhắc nợ không hợp lệ."),
      );
    }

    const summary = await runScheduledReminders({
      ownerId,
      overdueDaysThreshold: parsed.data.overdueDaysThreshold,
      contractExpiryDaysThreshold: parsed.data.contractExpiryDaysThreshold,
    });

    return successResponse({ summary });
  } catch (error) {
    return errorResponse(error);
  }
}
