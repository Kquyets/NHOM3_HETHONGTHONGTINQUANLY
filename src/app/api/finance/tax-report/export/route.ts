import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../../lib/auth/with-auth";
import {
  buildTaxReportCsv,
  generateRentalTaxReport,
} from "../../../../../modules/finance/tax-report.service";
import { errorResponse } from "../../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { searchParams } = new URL(request.url);
    const taxYearRaw = searchParams.get("taxYear");
    const quarterRaw = searchParams.get("quarter");
    const propertyId = searchParams.get("propertyId") || undefined;

    const taxYear = taxYearRaw ? Number.parseInt(taxYearRaw, 10) : new Date().getFullYear();
    const quarter = quarterRaw ? Number.parseInt(quarterRaw, 10) : null;

    const report = await generateRentalTaxReport(ctx.userId, ctx.role, {
      taxYear: Number.isFinite(taxYear) ? taxYear : new Date().getFullYear(),
      quarter: quarter && [1, 2, 3, 4].includes(quarter) ? quarter : null,
      propertyId,
    });

    const csv = buildTaxReportCsv(report);
    const suffix = report.quarter ? `${report.taxYear}-Q${report.quarter}` : `${report.taxYear}`;
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="to-khai-01-BDS-${suffix}.csv"`,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
