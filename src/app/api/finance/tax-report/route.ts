import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  generateRentalTaxReport,
  upsertTaxConfig,
} from "../../../../modules/finance/tax-report.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const TaxConfigUpdateSchema = z.object({
  taxYear: z.number().int().min(2020).max(2050).optional(),
  annualThresholdVnd: z.number().min(0).optional(),
  vatRatePercent: z.number().min(0).max(100).optional(),
  pitRatePercent: z.number().min(0).max(100).optional(),
  warningRatioPercent: z.number().int().min(1).max(100).optional(),
  declarationFormCode: z.string().trim().min(1).max(32).optional(),
  policyNote: z.string().nullable().optional(),
});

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
    const body = await parseJsonBody(request, TaxConfigUpdateSchema, "Cấu hình thuế không hợp lệ.");
    const config = await upsertTaxConfig(ctx.userId, ctx.role, {
      taxYear: body.taxYear ?? new Date().getFullYear(),
      annualThresholdVnd: body.annualThresholdVnd,
      vatRatePercent: body.vatRatePercent,
      pitRatePercent: body.pitRatePercent,
      warningRatioPercent: body.warningRatioPercent,
      declarationFormCode: body.declarationFormCode,
      policyNote: body.policyNote,
    });
    return successResponse(config);
  } catch (error) {
    return errorResponse(error);
  }
}
