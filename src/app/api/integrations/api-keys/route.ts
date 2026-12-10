import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { createApiKey, listApiKeys, VALID_API_SCOPES } from "../../../../modules/integrations/api-key.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const CreateApiKeySchema = z.object({
  name: z.string().trim().min(1, "Tên API key không được để trống.").max(120),
  scopes: z
    .array(z.enum(VALID_API_SCOPES))
    .min(1, "API key phải có ít nhất 1 phạm vi quyền hợp lệ."),
});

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
    const body = await parseJsonBody(request, CreateApiKeySchema, "Thông tin API key không hợp lệ.");
    const created = await createApiKey(ctx.userId, ctx.role, body);
    return successResponse(created, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
