import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AppError } from "../../../errors/app-error";

const { mockHandleMcp, mockVerifyApiKey, mockLookupUnpaid, mockLookupRooms } = vi.hoisted(() => ({
  mockHandleMcp: vi.fn(),
  mockVerifyApiKey: vi.fn(),
  mockLookupUnpaid: vi.fn(),
  mockLookupRooms: vi.fn(),
}));

vi.mock("../../../modules/integrations/mcp-server.service", () => ({
  handleMcpJsonRpcRequest: mockHandleMcp,
}));

vi.mock("../../../modules/integrations/api-key.service", () => ({
  verifyApiKeyToken: mockVerifyApiKey,
}));

vi.mock("../../../modules/ai/ai-tools", () => ({
  toolLookupUnpaidInvoices: mockLookupUnpaid,
  toolLookupRooms: mockLookupRooms,
}));

import { POST as mcpPost } from "./route";
import { GET as publicInvoicesGet } from "../public/v1/invoices/route";
import { GET as publicRoomsGet } from "../public/v1/rooms/route";

describe("/api/mcp & /api/public/v1/* routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("forwards Authorization Bearer token to MCP JSON-RPC handler", async () => {
    mockHandleMcp.mockResolvedValue({ jsonrpc: "2.0", id: 1, result: { tools: [] } });
    const req = new NextRequest("http://localhost/api/mcp", {
      method: "POST",
      headers: { authorization: "Bearer hm_live_123" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const res = await mcpPost(req);
    expect(res.status).toBe(200);
    expect(mockHandleMcp).toHaveBeenCalledWith("Bearer hm_live_123", {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
    });
  });

  it("enforces invoices:read and rooms:read scopes on public API v1 routes", async () => {
    mockVerifyApiKey.mockResolvedValue({ keyId: "k-1", ownerId: "owner-1", scopes: ["invoices:read"] });
    mockLookupUnpaid.mockResolvedValue({ totalUnpaidInvoices: 1, invoices: [] });

    const invRes = await publicInvoicesGet(
      new NextRequest("http://localhost/api/public/v1/invoices?roomNumber=101", {
        headers: { authorization: "Bearer hm_live_123" },
      }),
    );
    expect(invRes.status).toBe(200);
    expect(mockVerifyApiKey).toHaveBeenCalledWith("Bearer hm_live_123", "invoices:read");

    mockVerifyApiKey.mockRejectedValueOnce(new AppError("FORBIDDEN", "Thiếu quyền rooms:read", []));
    const deniedRoomsRes = await publicRoomsGet(
      new NextRequest("http://localhost/api/public/v1/rooms", {
        headers: { authorization: "Bearer hm_live_123" },
      }),
    );
    expect(deniedRoomsRes.status).toBe(403);
  });
});
