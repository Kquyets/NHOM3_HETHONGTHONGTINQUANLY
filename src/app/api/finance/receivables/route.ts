import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { getTenantReceivablesReport } from "../../../../modules/finance/accounting.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const report = await getTenantReceivablesReport(ctx.userId, ctx.role);
    return successResponse(report);
  } catch (error) {
    return errorResponse(error);
  }
}
