import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import {
  buildJsonWithRefreshCookie,
  readRefreshCookie,
  REFRESH_COOKIE_NAME,
} from "../../../../lib/auth/cookies";
import { refreshTokens_ } from "../../../../modules/auth/auth.service";
import { errorResponse } from "../../../../utils/api-response";

// POST /api/auth/refresh
// Reads refreshToken from httpOnly cookie (with optional JSON body fallback for non-browser API clients).
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const cookieToken = readRefreshCookie(request);
    let rawRefreshToken = cookieToken;

    if (!rawRefreshToken) {
      const body = await request.json().catch(() => null);
      if (body && typeof body.refreshToken === "string") {
        rawRefreshToken = body.refreshToken;
      }
    }

    if (!rawRefreshToken) {
      return errorResponse(new AppError("UNAUTHORIZED", "Refresh token is missing."));
    }

    const tokens = await refreshTokens_(rawRefreshToken);

    return buildJsonWithRefreshCookie(
      { tokens: { accessToken: tokens.accessToken } },
      tokens.refreshToken,
      200,
    );
  } catch (error) {
    const res = errorResponse(error);
    if (res.status === 401 || res.status === 403) {
      res.headers.append(
        "Set-Cookie",
        `${REFRESH_COOKIE_NAME}=; Path=/api/auth; Max-Age=0; HttpOnly; SameSite=Lax`,
      );
    }
    return res;
  }
}
