import { type NextRequest } from "next/server";
import { AppError } from "../../../../../../errors/app-error";
import { requireAuthContext } from "../../../../../../lib/auth/with-auth";
import { checkRateLimit, getClientIp } from "../../../../../../lib/rate-limit";
import {
  requestContractSigningOtp,
  type OtpChannel,
} from "../../../../../../modules/contracts/contract-signing.service";
import { errorResponse, successResponse } from "../../../../../../utils/api-response";

type Params = { params: Promise<{ contractId: string }> };

// POST /api/contracts/[contractId]/sign/otp
export async function POST(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { contractId } = await params;
    const ipAddress = getClientIp(request);

    const rl = checkRateLimit(`contract-otp:${ctx.userId}:${contractId}`, {
      windowMs: 60_000,
      maxRequests: 5,
    });
    if (!rl.allowed) {
      return errorResponse(
        new AppError("RATE_LIMITED", "Bạn yêu cầu OTP quá nhanh. Vui lòng thử lại sau 1 phút.", []),
      );
    }

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const rawChannel = body?.channel;
    const channel: OtpChannel = rawChannel === "sms" ? "sms" : "email";

    const result = await requestContractSigningOtp(
      ctx.userId,
      ctx.role,
      contractId,
      channel,
      ipAddress,
    );
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
