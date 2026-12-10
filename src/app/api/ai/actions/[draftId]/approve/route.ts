import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../../../lib/auth/with-auth";
import { approveAiActionDraft } from "../../../../../../modules/ai/ai-agent.service";
import { errorResponse, successResponse } from "../../../../../../utils/api-response";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ draftId: string }> },
): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { draftId } = await context.params;
    const draft = await approveAiActionDraft(ctx.userId, ctx.role, draftId);
    return successResponse(draft);
  } catch (error) {
    return errorResponse(error);
  }
}
