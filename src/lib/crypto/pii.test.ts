import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptPii, encryptPii, maskNationalId } from "./pii";

describe("PII AES-256-GCM encryption and masking", () => {
  const origPiiKey = process.env.PII_ENCRYPTION_KEY;

  beforeEach(() => {
    process.env.PII_ENCRYPTION_KEY = "test-pii-secret-key-2026";
  });

  afterEach(() => {
    if (origPiiKey !== undefined) process.env.PII_ENCRYPTION_KEY = origPiiKey;
    else delete process.env.PII_ENCRYPTION_KEY;
  });

  it("encrypts and decrypts national ID round-trip while staying idempotent on ciphertext", () => {
    const plain = "079201001234";
    const encrypted = encryptPii(plain);
    expect(encrypted).not.toBeNull();
    expect(encrypted?.startsWith("enc:v1:")).toBe(true);
    expect(encrypted).not.toContain(plain);

    // Re-encrypting ciphertext should not double-encrypt
    expect(encryptPii(encrypted)).toBe(encrypted);
    expect(decryptPii(encrypted)).toBe(plain);
  });

  it("handles empty inputs, legacy plaintext pass-through, and corrupted ciphertext safely", () => {
    expect(encryptPii("  ")).toBeNull();
    expect(decryptPii(null)).toBeNull();
    expect(decryptPii("079099887766")).toBe("079099887766");
    expect(decryptPii("enc:v1:invalid")).toBeNull();
  });

  it("masks encrypted and short national IDs leaving only last 4 digits", () => {
    const encrypted = encryptPii("001201009876");
    expect(maskNationalId(encrypted)).toBe("********9876");
    expect(maskNationalId("1234")).toBe("****");
    expect(maskNationalId("enc:v1:00:11:22")).toBeNull();
  });
});
