import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { listReminderLogs } from "../../../../modules/notifications/reminder.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

// GET /api/reminders/logs
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const logs = await listReminderLogs(ctx.userId, ctx.role);
    return successResponse({ logs });
  } catch (error) {
    return errorResponse(error);
  }
}
