import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { listAiActionHistory } from "../../../../modules/ai/ai-agent.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    if (ctx.role !== "owner" && ctx.role !== "manager") {
      throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới xem được nhật ký tác vụ AI.", []);
    }
    const history = await listAiActionHistory(ctx.userId);
    return successResponse(history);
  } catch (error) {
    return errorResponse(error);
  }
}
