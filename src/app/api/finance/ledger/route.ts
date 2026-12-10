import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  getGeneralLedgerReport,
  syncLedgerFromOperations,
} from "../../../../modules/finance/accounting.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { searchParams } = new URL(request.url);
    const shouldSync = searchParams.get("sync") === "true";

    if (shouldSync) {
      await syncLedgerFromOperations(ctx.userId, ctx.role);
    }

    const report = await getGeneralLedgerReport(ctx.userId, ctx.role, {
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
      propertyId: searchParams.get("propertyId") || undefined,
    });
    return successResponse(report);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const synced = await syncLedgerFromOperations(ctx.userId, ctx.role);
    return successResponse(synced);
  } catch (error) {
    return errorResponse(error);
  }
}
