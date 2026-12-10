import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../../lib/auth/with-auth";
import { revokeApiKey } from "../../../../../modules/integrations/api-key.service";
import { errorResponse, successResponse } from "../../../../../utils/api-response";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ keyId: string }> },
): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { keyId } = await context.params;
    await revokeApiKey(ctx.userId, ctx.role, keyId);
    return successResponse({ revoked: true });
  } catch (error) {
    return errorResponse(error);
  }
}
