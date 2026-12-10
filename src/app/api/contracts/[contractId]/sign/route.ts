import { type NextRequest } from "next/server";
import { AppError } from "../../../../../errors/app-error";
import { requireAuthContext } from "../../../../../lib/auth/with-auth";
import { getClientIp } from "../../../../../lib/rate-limit";
import {
  bumpContractVersionForResign,
  getContractSigningSummary,
  signContractWithOtp,
} from "../../../../../modules/contracts/contract-signing.service";
import { errorResponse, successResponse } from "../../../../../utils/api-response";

type Params = { params: Promise<{ contractId: string }> };

// GET /api/contracts/[contractId]/sign
export async function GET(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { contractId } = await params;
    const summary = await getContractSigningSummary(ctx.userId, ctx.role, contractId);
    return successResponse(summary);
  } catch (error) {
    return errorResponse(error);
  }
}

// POST /api/contracts/[contractId]/sign
export async function POST(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { contractId } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

    if (!body || typeof body !== "object") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Dữ liệu gửi lên không hợp lệ."));
    }

    if (body.action === "bump-version") {
      const summary = await bumpContractVersionForResign(ctx.userId, ctx.role, contractId);
      return successResponse(summary);
    }

    const otpCode = typeof body.otpCode === "string" ? body.otpCode : "";
    const signatureDataUrl =
      typeof body.signatureDataUrl === "string" ? body.signatureDataUrl : "";

    const summary = await signContractWithOtp({
      userId: ctx.userId,
      role: ctx.role,
      contractId,
      otpCode,
      signatureDataUrl,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return successResponse(summary);
  } catch (error) {
    return errorResponse(error);
  }
}
