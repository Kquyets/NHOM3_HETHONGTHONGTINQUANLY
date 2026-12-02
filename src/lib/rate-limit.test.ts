import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, clearAllRateLimits, getClientIp, resetRateLimitKey } from "./rate-limit";

describe("rate-limit", () => {
  beforeEach(() => {
    clearAllRateLimits();
  });

  it("allows requests within the window and blocks after maxRequests", () => {
    const now = 1_000_000;
    const opts = { windowMs: 60_000, maxRequests: 3 };

    expect(checkRateLimit("login:1.2.3.4", opts, now)).toMatchObject({ allowed: true, remaining: 2 });
    expect(checkRateLimit("login:1.2.3.4", opts, now + 100)).toMatchObject({ allowed: true, remaining: 1 });
    expect(checkRateLimit("login:1.2.3.4", opts, now + 200)).toMatchObject({ allowed: true, remaining: 0 });

    const blocked = checkRateLimit("login:1.2.3.4", opts, now + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(60);
  });

  it("resets the bucket after windowMs elapses or when resetRateLimitKey is called", () => {
    const now = 1_000_000;
    const opts = { windowMs: 10_000, maxRequests: 1 };

    expect(checkRateLimit("k", opts, now).allowed).toBe(true);
    expect(checkRateLimit("k", opts, now + 500).allowed).toBe(false);
    expect(checkRateLimit("k", opts, now + 10_001).allowed).toBe(true);

    expect(checkRateLimit("k", opts, now + 10_100).allowed).toBe(false);
    resetRateLimitKey("k");
    expect(checkRateLimit("k", opts, now + 10_200).allowed).toBe(true);
  });

  it("extracts client IP from x-forwarded-for or x-real-ip", () => {
    expect(
      getClientIp(new Request("http://localhost", { headers: { "x-forwarded-for": "203.0.113.5, 10.0.0.1" } })),
    ).toBe("203.0.113.5");
    expect(getClientIp(new Request("http://localhost", { headers: { "x-real-ip": "198.51.100.7" } }))).toBe(
      "198.51.100.7",
    );
    expect(getClientIp(new Request("http://localhost"))).toBe("127.0.0.1");
  });
});
