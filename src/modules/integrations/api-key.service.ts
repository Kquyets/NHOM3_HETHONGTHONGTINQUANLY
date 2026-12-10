import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { AppError } from "../../errors/app-error";
import { getDatabase } from "../../lib/database/client";
import { apiKeys } from "../../lib/database/schema";

export const VALID_API_SCOPES = [
  "invoices:read",
  "rooms:read",
  "contracts:read",
  "tenants:read",
  "maintenance:read",
  "stats:read",
] as const;

export type ApiKeyScope = (typeof VALID_API_SCOPES)[number];

export type ApiKeySummaryDto = {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: ApiKeyScope[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

export type CreatedApiKeyDto = ApiKeySummaryDto & {
  plainTextKey: string;
};

export function hashApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey.trim()).digest("hex");
}

export async function createApiKey(
  userId: string,
  role: string,
  input: { name: string; scopes: string[] },
): Promise<CreatedApiKeyDto> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới được tạo API key.", []);
  }

  const name = (input.name || "").trim();
  if (!name) {
    throw new AppError("VALIDATION_ERROR", "Tên API key không được để trống.", [
      { field: "name", message: "Tên API key không được để trống." },
    ]);
  }

  const validSet = new Set<string>(VALID_API_SCOPES);
  const scopes = Array.from(
    new Set((input.scopes || []).filter((s): s is ApiKeyScope => validSet.has(s))),
  );

  if (scopes.length === 0) {
    throw new AppError("VALIDATION_ERROR", "API key phải có ít nhất 1 phạm vi quyền hợp lệ.", [
      { field: "scopes", message: "Chọn tối thiểu 1 quyền đọc dữ liệu." },
    ]);
  }

  const secret = randomBytes(24).toString("hex");
  const plainTextKey = `hm_live_${secret}`;
  const keyPrefix = `${plainTextKey.slice(0, 16)}...`;
  const keyHash = hashApiKey(plainTextKey);

  const db = getDatabase();
  const [inserted] = await db
    .insert(apiKeys)
    .values({
      ownerId: userId,
      name,
      keyPrefix,
      keyHash,
      scopes,
    })
    .returning();

  return {
    id: inserted.id,
    name: inserted.name,
    keyPrefix: inserted.keyPrefix,
    scopes: inserted.scopes as ApiKeyScope[],
    lastUsedAt: null,
    revokedAt: null,
    createdAt: inserted.createdAt.toISOString(),
    plainTextKey,
  };
}

export async function listApiKeys(userId: string, role: string): Promise<ApiKeySummaryDto[]> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Bạn không có quyền xem danh sách API key.", []);
  }
  const db = getDatabase();
  const rows = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.ownerId, userId))
    .orderBy(desc(apiKeys.createdAt));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    keyPrefix: r.keyPrefix,
    scopes: r.scopes as ApiKeyScope[],
    lastUsedAt: r.lastUsedAt ? r.lastUsedAt.toISOString() : null,
    revokedAt: r.revokedAt ? r.revokedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function revokeApiKey(userId: string, role: string, keyId: string): Promise<void> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Bạn không có quyền thu hồi API key.", []);
  }
  const db = getDatabase();
  const [updated] = await db
    .update(apiKeys)
    .set({ revokedAt: new Date() })
    .where(and(eq(apiKeys.id, keyId), eq(apiKeys.ownerId, userId)))
    .returning({ id: apiKeys.id });

  if (!updated) {
    throw new AppError("NOT_FOUND", "Không tìm thấy API key cần thu hồi.", []);
  }
}

export async function verifyApiKeyToken(
  bearerHeaderOrToken: string | null | undefined,
  requiredScope?: ApiKeyScope,
): Promise<{ keyId: string; ownerId: string; scopes: ApiKeyScope[] }> {
  const raw = (bearerHeaderOrToken || "").replace(/^Bearer\s+/i, "").trim();
  if (!raw || !raw.startsWith("hm_live_")) {
    throw new AppError("UNAUTHORIZED", "Thiếu hoặc sai định dạng API Key Bearer token.", []);
  }

  const db = getDatabase();
  const keyHash = hashApiKey(raw);
  const [row] = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.keyHash, keyHash))
    .limit(1);

  if (!row || row.revokedAt !== null) {
    throw new AppError("UNAUTHORIZED", "API Key không hợp lệ hoặc đã bị thu hồi.", []);
  }

  const grantedScopes = (row.scopes ?? []) as ApiKeyScope[];
  if (requiredScope && !grantedScopes.includes(requiredScope)) {
    throw new AppError(
      "FORBIDDEN",
      `API Key thiếu phạm vi quyền bắt buộc: ${requiredScope}.`,
      [],
    );
  }

  await db
    .update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, row.id));

  return {
    keyId: row.id,
    ownerId: row.ownerId,
    scopes: grantedScopes,
  };
}
