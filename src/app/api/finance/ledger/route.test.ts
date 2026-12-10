import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  mockRequireAuthContext,
  mockSyncLedger,
  mockGetLedger,
  mockBuildLedgerCsv,
  mockGetReceivables,
} = vi.hoisted(() => ({
  mockRequireAuthContext: vi.fn(),
  mockSyncLedger: vi.fn(),
  mockGetLedger: vi.fn(),
  mockBuildLedgerCsv: vi.fn(),
  mockGetReceivables: vi.fn(),
}));

vi.mock("../../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../../modules/finance/accounting.service", () => ({
  syncLedgerFromOperations: mockSyncLedger,
  getGeneralLedgerReport: mockGetLedger,
  buildLedgerCsv: mockBuildLedgerCsv,
  getTenantReceivablesReport: mockGetReceivables,
}));

import { GET as getLedger, POST as postSyncLedger } from "./route";
import { GET as exportLedger } from "./export/route";
import { GET as getReceivables } from "../receivables/route";

describe("/api/finance/ledger & /api/finance/receivables routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
  });

  it("supports ?sync=true before fetching general ledger report", async () => {
    mockSyncLedger.mockResolvedValue({ syncedCount: 3 });
    mockGetLedger.mockResolvedValue({ totalDebit: 5000000, totalCredit: 5000000, isBalanced: true });

    const req = new NextRequest("http://localhost/api/finance/ledger?sync=true&from=2026-12-01");
    const res = await getLedger(req);
    expect(res.status).toBe(200);
    expect(mockSyncLedger).toHaveBeenCalledWith("owner-1", "owner");
    expect(mockGetLedger).toHaveBeenCalledWith("owner-1", "owner", {
      from: "2026-12-01",
      to: undefined,
      propertyId: undefined,
    });
  });

  it("runs manual sync on POST /api/finance/ledger", async () => {
    mockSyncLedger.mockResolvedValue({ syncedCount: 2 });
    const res = await postSyncLedger(new NextRequest("http://localhost/api/finance/ledger", { method: "POST" }));
    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ syncedCount: 2 });
  });

  it("exports balanced general ledger CSV and tenant receivables", async () => {
    mockGetLedger.mockResolvedValue({ totalDebit: 100, totalCredit: 100 });
    mockBuildLedgerCsv.mockReturnValue("\uFEFFcol\nval");
    const csvRes = await exportLedger(new NextRequest("http://localhost/api/finance/ledger/export"));
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("content-disposition")).toContain("so-cai-ke-toan.csv");

    mockGetReceivables.mockResolvedValue({ totalReceivableVnd: 3500000, unpaidInvoiceCount: 1 });
    const arRes = await getReceivables(new NextRequest("http://localhost/api/finance/receivables"));
    expect(arRes.status).toBe(200);
    expect((await arRes.json()).data.totalReceivableVnd).toBe(3500000);
  });
});
