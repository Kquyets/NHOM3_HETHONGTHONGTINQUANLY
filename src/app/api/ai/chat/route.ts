import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { processAiQuery } from "../../../../modules/ai/ai.service";
import { AppError } from "../../../../errors/app-error";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const AiChatBodySchema = z.object({
  message: z.string().trim().min(1, "Nội dung câu hỏi không được để trống."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        text: z.string(),
      }),
    )
    .optional(),
});

// POST /api/ai/chat — Process natural language query with AI assistant
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);

    if (ctx.role !== "owner" && ctx.role !== "manager" && ctx.role !== "tenant") {
      throw new AppError(
        "FORBIDDEN",
        "Bạn không có quyền truy cập chức năng này.",
        [],
      );
    }

    const body = await parseJsonBody(request, AiChatBodySchema, "Nội dung câu hỏi không hợp lệ.");

    const result = await processAiQuery({
      userId: ctx.userId,
      role: ctx.role,
      message: body.message,
      history: body.history,
    });

    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
