import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  generateRentalTaxReport,
  upsertTaxConfig,
} from "../../../../modules/finance/tax-report.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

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
    return successResponse(report);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const body = await request.json().catch(() => ({}));
    const config = await upsertTaxConfig(ctx.userId, ctx.role, {
      taxYear: typeof body?.taxYear === "number" ? body.taxYear : new Date().getFullYear(),
      annualThresholdVnd:
        typeof body?.annualThresholdVnd === "number" ? body.annualThresholdVnd : undefined,
      vatRatePercent: typeof body?.vatRatePercent === "number" ? body.vatRatePercent : undefined,
      pitRatePercent: typeof body?.pitRatePercent === "number" ? body.pitRatePercent : undefined,
      warningRatioPercent:
        typeof body?.warningRatioPercent === "number" ? body.warningRatioPercent : undefined,
      declarationFormCode:
        typeof body?.declarationFormCode === "string" ? body.declarationFormCode : undefined,
      policyNote:
        typeof body?.policyNote === "string" || body?.policyNote === null
          ? body.policyNote
          : undefined,
    });
    return successResponse(config);
  } catch (error) {
    return errorResponse(error);
  }
}
