import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { buildJsonWithRefreshCookie } from "../../../../lib/auth/cookies";
import { checkRateLimit, getClientIp, resetRateLimitKey } from "../../../../lib/rate-limit";
import { login } from "../../../../modules/auth/auth.service";
import { errorResponse } from "../../../../utils/api-response";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;

// POST /api/auth/login
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, {
      windowMs: LOGIN_WINDOW_MS,
      maxRequests: LOGIN_MAX_ATTEMPTS * 3,
    });
    if (!ipLimit.allowed) {
      const res = errorResponse(
        new AppError(
          "RATE_LIMITED",
          `Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau ${ipLimit.retryAfterSeconds} giây.`,
        ),
      );
      res.headers.set("Retry-After", String(ipLimit.retryAfterSeconds));
      return res;
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Request body must be JSON."));
    }

    const { email, password } = body as Record<string, unknown>;

    if (typeof email !== "string" || !email.trim()) {
      return errorResponse(new AppError("VALIDATION_ERROR", "Email is required."));
    }
    if (typeof password !== "string" || !password) {
      return errorResponse(new AppError("VALIDATION_ERROR", "Password is required."));
    }

    const accountKey = `login:account:${ip}:${email.trim().toLowerCase()}`;
    const accountLimit = checkRateLimit(accountKey, {
      windowMs: LOGIN_WINDOW_MS,
      maxRequests: LOGIN_MAX_ATTEMPTS,
    });
    if (!accountLimit.allowed) {
      const res = errorResponse(
        new AppError(
          "RATE_LIMITED",
          `Tài khoản tạm thời bị giới hạn đăng nhập. Vui lòng thử lại sau ${accountLimit.retryAfterSeconds} giây.`,
        ),
      );
      res.headers.set("Retry-After", String(accountLimit.retryAfterSeconds));
      return res;
    }

    const { user, tokens } = await login({ email, password });
    resetRateLimitKey(accountKey);

    return buildJsonWithRefreshCookie(
      { user, tokens: { accessToken: tokens.accessToken } },
      tokens.refreshToken,
      200,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
