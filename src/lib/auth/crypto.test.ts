import { scryptSync } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockLimit = vi.fn();
const mockDb = {
  select: vi.fn(() => ({
    from: vi.fn(() => ({
      where: vi.fn(() => ({
        limit: mockLimit,
      })),
    })),
  })),
};

vi.mock("../database/client", () => ({
  getDatabase: () => mockDb,
}));

import { hashPassword, verifyPassword } from "./password";
import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from "./jwt";
import { requireAuthContext } from "./with-auth";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("password credentials", () => {
  it("verifies only the password used to create a salted hash", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash).not.toContain("correct horse battery staple");
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("wrong password", hash)).toBe(false);
  });

  it("verifies legacy scrypt hashes from earlier database seeds", async () => {
    const saltHex = "0123456789abcdef0123456789abcdef";
    const digestHex = scryptSync("DemoPassword123!", Buffer.from(saltHex, "hex"), 64, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    }).toString("hex");
    const legacyHash = `scrypt$16384$8$1$${saltHex}$${digestHex}`;

    expect(await verifyPassword("DemoPassword123!", legacyHash)).toBe(true);
    expect(await verifyPassword("WrongPassword123!", legacyHash)).toBe(false);
  });

  it("rejects malformed or out-of-range scrypt hashes safely", async () => {
    expect(await verifyPassword("DemoPassword123!", "scrypt$16384$8$1$bad$bad")).toBe(false);
    expect(
      await verifyPassword(
        "DemoPassword123!",
        "scrypt$1073741824$8$1$0123456789abcdef0123456789abcdef$" + "00".repeat(64),
      ),
    ).toBe(false);
  });
});

describe("jwt bearer tokens", () => {
  const user = { id: "d6c72ff9-c144-4707-b05f-02520fc637af", role: "owner" as const };

  beforeEach(() => {
    process.env.JWT_SECRET = "0123456789abcdef0123456789abcdef";
    process.env.JWT_REFRESH_SECRET = "abcdef0123456789abcdef0123456789";
  });

  it("signs an access token that verifies to its subject and role", () => {
    const token = signAccessToken({ sub: user.id, role: user.role });
    expect(verifyAccessToken(token)).toMatchObject({ sub: user.id, role: user.role, type: "access" });
  });

  it("signs and verifies a refresh token while rejecting wrong token types", () => {
    const refresh = signRefreshToken({ sub: user.id, jti: "token-1" });
    expect(verifyRefreshToken(refresh)).toMatchObject({ sub: user.id, jti: "token-1", type: "refresh" });
    expect(() => verifyAccessToken(refresh)).toThrow();
  });

  it("rejects a token modified after signing", () => {
    const token = signAccessToken({ sub: user.id, role: user.role });
    const tampered = token.endsWith("x") ? `${token.slice(0, -1)}y` : `${token.slice(0, -1)}x`;
    expect(() => verifyAccessToken(tampered)).toThrow();
  });

  it("rejects requests without a bearer token before accessing PostgreSQL", async () => {
    await expect(
      requireAuthContext(new NextRequest("http://localhost/api/properties")),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("authenticates requests with jwt.ts signed access token when user is active", async () => {
    mockLimit.mockResolvedValueOnce([{ id: user.id, role: user.role, status: "active" }]);
    const token = signAccessToken({ sub: user.id, role: user.role });
    const authUser = await requireAuthContext(
      new NextRequest("http://localhost/api/rooms/room-1", {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect(authUser).toEqual({ userId: user.id, role: user.role });
  });

  it("rejects valid token when user account is suspended or missing", async () => {
    const token = signAccessToken({ sub: user.id, role: user.role });

    mockLimit.mockResolvedValueOnce([]);
    await expect(
      requireAuthContext(
        new NextRequest("http://localhost/api/rooms/room-1", {
          headers: { authorization: `Bearer ${token}` },
        }),
      ),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    mockLimit.mockResolvedValueOnce([{ id: user.id, role: user.role, status: "disabled" }]);
    await expect(
      requireAuthContext(
        new NextRequest("http://localhost/api/rooms/room-1", {
          headers: { authorization: `Bearer ${token}` },
        }),
      ),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
