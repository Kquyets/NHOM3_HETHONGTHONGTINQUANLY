import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { createApiKey, listApiKeys } from "../../../../modules/integrations/api-key.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const keys = await listApiKeys(ctx.userId, ctx.role);
    return successResponse({ keys });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const body = await request.json().catch(() => ({}));
    const created = await createApiKey(ctx.userId, ctx.role, {
      name: typeof body?.name === "string" ? body.name : "",
      scopes: Array.isArray(body?.scopes) ? body.scopes : [],
    });
    return successResponse(created, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
