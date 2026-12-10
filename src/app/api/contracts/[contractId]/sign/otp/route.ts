import { type NextRequest } from "next/server";
import { z } from "zod";
import { AppError } from "../../../../../../errors/app-error";
import { requireAuthContext } from "../../../../../../lib/auth/with-auth";
import { checkRateLimit, getClientIp } from "../../../../../../lib/rate-limit";
import {
  requestContractSigningOtp,
} from "../../../../../../modules/contracts/contract-signing.service";
import { errorResponse, successResponse } from "../../../../../../utils/api-response";

const RequestOtpSchema = z.object({
  channel: z.enum(["email", "sms"]).default("email"),
});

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

    const rawBody = await request.json().catch(() => ({}));
    const parsed = RequestOtpSchema.safeParse(rawBody);
    const channel = parsed.success ? parsed.data.channel : "email";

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
