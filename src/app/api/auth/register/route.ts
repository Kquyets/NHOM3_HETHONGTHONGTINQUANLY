import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { buildJsonWithRefreshCookie } from "../../../../lib/auth/cookies";
import { checkRateLimit, getClientIp } from "../../../../lib/rate-limit";
import { register } from "../../../../modules/auth/auth.service";
import { errorResponse } from "../../../../utils/api-response";

// POST /api/auth/register
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`register:ip:${ip}`, {
      windowMs: 15 * 60 * 1000,
      maxRequests: 15,
    });
    if (!limit.allowed) {
      const res = errorResponse(
        new AppError(
          "RATE_LIMITED",
          `Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
        ),
      );
      res.headers.set("Retry-After", String(limit.retryAfterSeconds));
      return res;
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Request body must be JSON."));
    }

    const { email, password, role, fullName, phone } = body as Record<string, unknown>;

    if (typeof email !== "string" || !email.trim()) {
      return errorResponse(new AppError("VALIDATION_ERROR", "Email is required."));
    }
    if (typeof password !== "string" || !password) {
      return errorResponse(new AppError("VALIDATION_ERROR", "Password is required."));
    }
    if (role !== "owner" && role !== "manager" && role !== "tenant") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Role must be 'owner', 'manager', or 'tenant'."));
    }

    const { user, tokens } = await register({
      email,
      password,
      role,
      fullName: typeof fullName === "string" ? fullName : undefined,
      phone: typeof phone === "string" ? phone : undefined,
    });

    return buildJsonWithRefreshCookie(
      { user, tokens: { accessToken: tokens.accessToken } },
      tokens.refreshToken,
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
