import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../../lib/auth/with-auth";
import { getClientIp } from "../../../../../lib/rate-limit";
import {
  bumpContractVersionForResign,
  getContractSigningSummary,
  signContractWithOtp,
} from "../../../../../modules/contracts/contract-signing.service";
import { errorResponse, successResponse } from "../../../../../utils/api-response";
import { parseJsonBody } from "../../../../../utils/validation";

const ContractSignBodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("bump-version") }),
]).or(
  z.object({
    action: z.undefined().optional(),
    otpCode: z.string().trim().min(1, "Mã OTP không được để trống."),
    signatureDataUrl: z.string().trim().min(1, "Chữ ký điện tử không được để trống."),
  }),
);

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
    const body = await parseJsonBody(
      request,
      ContractSignBodySchema,
      "Dữ liệu gửi lên không hợp lệ.",
    );

    if (body.action === "bump-version") {
      const summary = await bumpContractVersionForResign(ctx.userId, ctx.role, contractId);
      return successResponse(summary);
    }

    const summary = await signContractWithOtp({
      userId: ctx.userId,
      role: ctx.role,
      contractId,
      otpCode: body.otpCode,
      signatureDataUrl: body.signatureDataUrl,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return successResponse(summary);
  } catch (error) {
    return errorResponse(error);
  }
}
