import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireAuthContext, mockCreateKey, mockListKeys, mockRevokeKey, mockBuildOpenApi } =
  vi.hoisted(() => ({
    mockRequireAuthContext: vi.fn(),
    mockCreateKey: vi.fn(),
    mockListKeys: vi.fn(),
    mockRevokeKey: vi.fn(),
    mockBuildOpenApi: vi.fn(),
  }));

vi.mock("../../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../../modules/integrations/api-key.service", () => ({
  VALID_API_SCOPES: [
    "invoices:read",
    "rooms:read",
    "contracts:read",
    "tenants:read",
    "maintenance:read",
    "stats:read",
  ],
  createApiKey: mockCreateKey,
  listApiKeys: mockListKeys,
  revokeApiKey: mockRevokeKey,
}));

vi.mock("../../../../modules/integrations/openapi.service", () => ({
  buildOpenApiSpec: mockBuildOpenApi,
}));

import { GET as listKeysRoute, POST as createKeyRoute } from "./route";
import { DELETE as deleteKeyRoute } from "./[keyId]/route";
import { GET as getOpenApiRoute } from "../../openapi.json/route";

describe("/api/integrations/api-keys & /api/openapi.json routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
  });

  it("lists, creates (201), and revokes scoped API keys", async () => {
    mockListKeys.mockResolvedValue([{ id: "k-1", name: "Claude MCP" }]);
    const listRes = await listKeysRoute(new NextRequest("http://localhost/api/integrations/api-keys"));
    expect(listRes.status).toBe(200);

    mockCreateKey.mockResolvedValue({ id: "k-2", plainTextKey: "hm_live_abc", scopes: ["invoices:read"] });
    const postRes = await createKeyRoute(
      new NextRequest("http://localhost/api/integrations/api-keys", {
        method: "POST",
        body: JSON.stringify({ name: "Claude MCP", scopes: ["invoices:read"] }),
      }),
    );
    expect(postRes.status).toBe(201);
    expect((await postRes.json()).data.plainTextKey).toBe("hm_live_abc");

    mockRevokeKey.mockResolvedValue(undefined);
    const delRes = await deleteKeyRoute(
      new NextRequest("http://localhost/api/integrations/api-keys/k-2", { method: "DELETE" }),
      { params: Promise.resolve({ keyId: "k-2" }) },
    );
    expect(delRes.status).toBe(200);
    expect(mockRevokeKey).toHaveBeenCalledWith("owner-1", "owner", "k-2");
  });

  it("serves OpenAPI 3.1 JSON spec using request host", async () => {
    mockBuildOpenApi.mockReturnValue({ openapi: "3.1.0", paths: {} });
    const res = await getOpenApiRoute(new NextRequest("https://app.hmanagers.vn/api/openapi.json"));
    expect(res.status).toBe(200);
    expect(mockBuildOpenApi).toHaveBeenCalledWith("https://app.hmanagers.vn");
    expect((await res.json()).openapi).toBe("3.1.0");
  });
});
