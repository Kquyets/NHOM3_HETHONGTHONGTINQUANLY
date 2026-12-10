import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../../../lib/auth/with-auth";
import { rejectAiActionDraft } from "../../../../../../modules/ai/ai-agent.service";
import { errorResponse, successResponse } from "../../../../../../utils/api-response";
import { parseJsonBody } from "../../../../../../utils/validation";

const RejectDraftSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ draftId: string }> },
): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { draftId } = await context.params;
    const body = await parseJsonBody(request, RejectDraftSchema, "Lý do từ chối không hợp lệ.");
    const draft = await rejectAiActionDraft(ctx.userId, ctx.role, draftId, body.reason);
    return successResponse(draft);
  } catch (error) {
    return errorResponse(error);
  }
}
