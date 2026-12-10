import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireAuthContext, mockListLogs, mockReconcile } = vi.hoisted(() => ({
  mockRequireAuthContext: vi.fn(),
  mockListLogs: vi.fn(),
  mockReconcile: vi.fn(),
}));

vi.mock("../../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../../modules/finance/accounting.service", () => ({
  listRecentBankWebhooks: mockListLogs,
  reconcileBankWebhook: mockReconcile,
}));

import { GET as getWebhooks, POST as postWebhook } from "./route";

describe("/api/webhooks/bank routes", () => {
  const origSecret = process.env.BANK_WEBHOOK_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.BANK_WEBHOOK_SECRET;
  });

  afterEach(() => {
    if (origSecret !== undefined) process.env.BANK_WEBHOOK_SECRET = origSecret;
    else delete process.env.BANK_WEBHOOK_SECRET;
  });

  it("denies GET recent webhooks for tenant role", async () => {
    mockRequireAuthContext.mockResolvedValue({ userId: "tenant-1", role: "tenant" });
    const res = await getWebhooks(new NextRequest("http://localhost/api/webhooks/bank"));
    expect(res.status).toBe(403);
  });

  it("accepts external provider webhook when x-webhook-secret matches BANK_WEBHOOK_SECRET", async () => {
    process.env.BANK_WEBHOOK_SECRET = "super-secret-token";
    mockReconcile.mockResolvedValue({ status: "reconciled", matchedInvoiceId: "inv-1" });

    const req = new NextRequest("http://localhost/api/webhooks/bank", {
      method: "POST",
      headers: { "x-webhook-secret": "super-secret-token" },
      body: JSON.stringify({
        gateway: "sepay",
        referenceCode: "FT12345",
        transferAmount: 3500000,
        content: "TT P101 202612",
      }),
    });
    const res = await postWebhook(req);
    expect(res.status).toBe(200);
    expect(mockRequireAuthContext).not.toHaveBeenCalled();
    expect(mockReconcile).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "sepay",
        transactionRef: "FT12345",
        transferAmount: 3500000,
        transferContent: "TT P101 202612",
      }),
    );
  });

  it("rejects mismatched secret when caller is unauthenticated", async () => {
    process.env.BANK_WEBHOOK_SECRET = "super-secret-token";
    mockRequireAuthContext.mockRejectedValue(new Error("Unauthorized"));

    const req = new NextRequest("http://localhost/api/webhooks/bank", {
      method: "POST",
      headers: { "x-webhook-secret": "wrong" },
      body: JSON.stringify({ transactionRef: "FT1", transferAmount: 1000 }),
    });
    const res = await postWebhook(req);
    expect(res.status).toBe(500);
  });
});
