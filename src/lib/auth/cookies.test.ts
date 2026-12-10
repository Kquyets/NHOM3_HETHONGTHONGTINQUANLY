import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import {
  buildJsonClearingRefreshCookie,
  buildJsonWithRefreshCookie,
  readRefreshCookie,
  REFRESH_COOKIE_NAME,
} from "./cookies";

describe("auth cookies helpers", () => {
  it("sets httpOnly refresh cookie on JSON responses", async () => {
    const res = buildJsonWithRefreshCookie({ ok: true }, "token-abc", 201);
    expect(res.status).toBe(201);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${REFRESH_COOKIE_NAME}=token-abc`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Path=/api/auth");
    expect(await res.json()).toEqual({ success: true, data: { ok: true } });
  });

  it("clears httpOnly refresh cookie on logout responses", () => {
    const res = buildJsonClearingRefreshCookie({ message: "ok" });
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${REFRESH_COOKIE_NAME}=;`);
    expect(setCookie).toContain("Max-Age=0");
  });

  it("reads refresh cookie from NextRequest", () => {
    const req = new NextRequest("http://localhost/api/auth/refresh", {
      headers: { cookie: `${REFRESH_COOKIE_NAME}=my-refresh-token` },
    });
    expect(readRefreshCookie(req)).toBe("my-refresh-token");

    const emptyReq = new NextRequest("http://localhost/api/auth/refresh");
    expect(readRefreshCookie(emptyReq)).toBe("");
  });
});
