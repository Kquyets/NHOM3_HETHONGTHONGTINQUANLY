import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { getJwtSecret } from "../../config/env";

const ENCRYPTION_PREFIX = "enc:v1:";

function deriveAesKey(): Buffer {
  let secret = process.env.PII_ENCRYPTION_KEY?.trim() || process.env.JWT_SECRET?.trim();
  if (!secret) {
    try {
      secret = getJwtSecret();
    } catch {
      secret = "hmanagers-dev-pii-encryption-key";
    }
  }
  return createHash("sha256").update(secret).digest();
}

/**
 * Encrypt sensitive personal identifiers (e.g. CCCD / CMND) using AES-256-GCM.
 */
export function encryptPii(plaintext: string | null | undefined): string | null {
  const clean = plaintext?.trim();
  if (!clean) return null;
  if (clean.startsWith(ENCRYPTION_PREFIX)) return clean;

  const key = deriveAesKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(clean, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${ENCRYPTION_PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypt AES-256-GCM encrypted PII values. Legacy plaintext strings pass through unchanged.
 */
export function decryptPii(ciphertext: string | null | undefined): string | null {
  const raw = ciphertext?.trim();
  if (!raw) return null;
  if (!raw.startsWith(ENCRYPTION_PREFIX)) return raw;

  const body = raw.slice(ENCRYPTION_PREFIX.length);
  const parts = body.split(":");
  if (parts.length !== 3) return null;

  const [ivHex, tagHex, dataHex] = parts;
  const key = deriveAesKey();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivHex, "hex"),
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/**
 * Mask CCCD/national ID for safe API responses (only last 4 digits visible).
 */
export function maskNationalId(rawOrEncrypted: string | null | undefined): string | null {
  let plaintext: string | null = null;
  try {
    plaintext = decryptPii(rawOrEncrypted);
  } catch {
    plaintext = null;
  }
  if (!plaintext) return null;

  const clean = plaintext.trim();
  if (clean.length <= 4) return "*".repeat(clean.length);
  return `${"*".repeat(clean.length - 4)}${clean.slice(-4)}`;
}
