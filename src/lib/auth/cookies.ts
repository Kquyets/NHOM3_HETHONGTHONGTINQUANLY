import { type NextRequest, NextResponse } from "next/server";
import { REFRESH_TOKEN_TTL_MS } from "./jwt";

export const REFRESH_COOKIE_NAME = "hmanagers_refresh_token";
const REFRESH_MAX_AGE_SECONDS = Math.floor(REFRESH_TOKEN_TTL_MS / 1000);

export function readRefreshCookie(request: NextRequest): string {
  return request.cookies.get(REFRESH_COOKIE_NAME)?.value?.trim() || "";
}

export function attachRefreshCookie(response: Response, refreshToken: string): NextResponse {
  const nextRes = NextResponse.json(null, { status: response.status, headers: response.headers });
  nextRes.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/auth",
    secure: process.env.NODE_ENV === "production",
    maxAge: REFRESH_MAX_AGE_SECONDS,
  });
  return nextRes;
}

export function buildJsonWithRefreshCookie<T>(
  data: T,
  refreshToken: string,
  status: 200 | 201 = 200,
): NextResponse {
  const response = NextResponse.json({ success: true, data }, { status });
  response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/auth",
    secure: process.env.NODE_ENV === "production",
    maxAge: REFRESH_MAX_AGE_SECONDS,
  });
  return response;
}

export function buildJsonClearingRefreshCookie<T>(data: T, status: 200 | 201 = 200): NextResponse {
  const response = NextResponse.json({ success: true, data }, { status });
  response.cookies.set(REFRESH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/auth",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
  return response;
}
