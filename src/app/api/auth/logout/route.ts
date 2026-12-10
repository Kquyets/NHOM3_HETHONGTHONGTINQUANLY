import { type NextRequest } from "next/server";
import { buildJsonClearingRefreshCookie, readRefreshCookie } from "../../../../lib/auth/cookies";
import { logout } from "../../../../modules/auth/auth.service";
import { errorResponse } from "../../../../utils/api-response";

// POST /api/auth/logout
export async function POST(request: NextRequest): Promise<Response> {
  try {
    let refreshToken = readRefreshCookie(request);
    if (!refreshToken) {
      const body = await request.json().catch(() => null);
      if (typeof body?.refreshToken === "string") {
        refreshToken = body.refreshToken;
      }
    }

    // Best-effort revocation — always return 200 and clear cookie
    await logout(refreshToken);

    return buildJsonClearingRefreshCookie({ message: "Logged out successfully." }, 200);
  } catch (error) {
    return errorResponse(error);
  }
}
