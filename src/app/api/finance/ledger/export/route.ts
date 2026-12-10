import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../../lib/auth/with-auth";
import {
  buildLedgerCsv,
  getGeneralLedgerReport,
} from "../../../../../modules/finance/accounting.service";
import { errorResponse } from "../../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { searchParams } = new URL(request.url);
    const report = await getGeneralLedgerReport(ctx.userId, ctx.role, {
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
      propertyId: searchParams.get("propertyId") || undefined,
    });

    const csv = buildLedgerCsv(report);
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="so-cai-ke-toan.csv"',
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
