import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../../../lib/auth/with-auth";
import { rejectAiActionDraft } from "../../../../../../modules/ai/ai-agent.service";
import { errorResponse, successResponse } from "../../../../../../utils/api-response";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ draftId: string }> },
): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { draftId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const reason = typeof body?.reason === "string" ? body.reason : undefined;
    const draft = await rejectAiActionDraft(ctx.userId, ctx.role, draftId, reason);
    return successResponse(draft);
  } catch (error) {
    return errorResponse(error);
  }
}
