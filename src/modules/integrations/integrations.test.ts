import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDb, mockLookupUnpaidInvoices, mockLookupRooms } = vi.hoisted(() => ({
  mockDb: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  },
  mockLookupUnpaidInvoices: vi.fn(),
  mockLookupRooms: vi.fn(),
}));

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

vi.mock("../ai/ai-tools", () => ({
  toolLookupUnpaidInvoices: mockLookupUnpaidInvoices,
  toolLookupRooms: mockLookupRooms,
  toolLookupContracts: vi.fn(),
  toolLookupMaintenanceRequests: vi.fn(),
  toolLookupTenants: vi.fn(),
  toolGetOverviewStats: vi.fn(),
}));

import { createApiKey, hashApiKey } from "./api-key.service";
import { handleMcpJsonRpcRequest } from "./mcp-server.service";
import { buildOpenApiSpec } from "./openapi.service";

describe("STT 13 OpenAPI Documentation & Scoped Read-Only MCP Server", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("generates OpenAPI 3.1.0 spec from Zod schemas with Bearer auth and MCP endpoint", () => {
    const spec = buildOpenApiSpec("https://app.hmanagers.vn");

    expect(spec.openapi).toBe("3.1.0");
    expect(spec.components.securitySchemes.bearerApiKey.type).toBe("http");
    expect(spec.components.schemas.UnpaidInvoicesResponse).toHaveProperty("properties");
    expect(spec.paths["/api/public/v1/invoices"]).toBeDefined();
    expect(spec.paths["/api/mcp"]).toBeDefined();
  });

  it("creates scoped API key storing only SHA-256 hash", async () => {
    mockDb.insert.mockReturnValueOnce({
      values: vi.fn().mockImplementation((vals: Record<string, unknown>) => ({
        returning: vi.fn().mockResolvedValue([
          {
            id: "key-1",
            ownerId: vals.ownerId,
            name: vals.name,
            keyPrefix: vals.keyPrefix,
            keyHash: vals.keyHash,
            scopes: vals.scopes,
            lastUsedAt: null,
            revokedAt: null,
            createdAt: new Date(),
          },
        ]),
      })),
    });

    const created = await createApiKey("owner-1", "owner", {
      name: "Claude Desktop MCP",
      scopes: ["invoices:read", "invalid:write"],
    });

    expect(created.plainTextKey.startsWith("hm_live_")).toBe(true);
    expect(created.scopes).toEqual(["invoices:read"]); // write/invalid scope filtered out
  });

  it("allows external AI agent to query unpaid invoices via MCP with invoices:read scope and blocks missing scope", async () => {
    const rawKey = "hm_live_abcdef1234567890abcdef1234567890";
    const keyHash = hashApiKey(rawKey);

    // 1. Key WITH invoices:read queries lookup_unpaid_invoices -> succeeds
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                id: "key-1",
                ownerId: "owner-1",
                keyHash,
                scopes: ["invoices:read"],
                revokedAt: null,
              },
            ]),
          }),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                id: "key-1",
                ownerId: "owner-1",
                keyHash,
                scopes: ["invoices:read"],
                revokedAt: null,
              },
            ]),
          }),
        }),
      });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    });

    mockLookupUnpaidInvoices.mockResolvedValue({
      totalUnpaidInvoices: 1,
      totalDebtAmount: 3_500_000,
      invoices: [{ invoiceId: "inv-1", roomNumber: "101", remainingDebt: 3_500_000 }],
    });

    const rpcResponse = await handleMcpJsonRpcRequest(`Bearer ${rawKey}`, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "lookup_unpaid_invoices", arguments: {} },
    });

    expect(mockLookupUnpaidInvoices).toHaveBeenCalledWith(
      { userId: "owner-1", role: "owner" },
      expect.any(Object),
    );
    expect(rpcResponse.result?.isError).toBe(false);
    const content = (rpcResponse.result?.content as Array<{ text: string }>)[0].text;
    expect(content).toContain("3500000");

    // 2. Key WITHOUT invoices:read is rejected with FORBIDDEN
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                id: "key-2",
                ownerId: "owner-1",
                keyHash,
                scopes: ["rooms:read"],
                revokedAt: null,
              },
            ]),
          }),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                id: "key-2",
                ownerId: "owner-1",
                keyHash,
                scopes: ["rooms:read"],
                revokedAt: null,
              },
            ]),
          }),
        }),
      });

    await expect(
      handleMcpJsonRpcRequest(`Bearer ${rawKey}`, {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "lookup_unpaid_invoices", arguments: {} },
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
