import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDb, mockListProperties, mockListInvoices } = vi.hoisted(() => ({
  mockDb: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  },
  mockListProperties: vi.fn(),
  mockListInvoices: vi.fn(),
}));

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

vi.mock("../properties/property.service", () => ({
  listProperties: mockListProperties,
}));

vi.mock("../invoices/invoice.service", () => ({
  listInvoices: mockListInvoices,
}));

import {
  buildDepositReceiveLines,
  buildDepositRefundLines,
  buildLedgerCsv,
  buildMaintenanceExpenseLines,
  buildRentPaymentLines,
  getGeneralLedgerReport,
  getTenantReceivablesReport,
  reconcileBankWebhook,
  recordDoubleEntryJournal,
} from "./accounting.service";

describe("STT 10 Double-Entry Accounting, Tenant AR & Bank Webhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListProperties.mockResolvedValue([{ id: "prop-1", ownerId: "owner-1", name: "Nhà A" }]);
  });

  it("enforces debit === credit on double-entry journals and across every accounting event", async () => {
    await expect(
      recordDoubleEntryJournal({
        ownerId: "owner-1",
        entryType: "adjustment",
        description: "Bút toán lệch",
        lines: [
          { accountCode: "111", accountName: "Tiền", debit: 500000, credit: 0 },
          { accountCode: "511", accountName: "Doanh thu", debit: 0, credit: 400000 },
        ],
      }),
    ).rejects.toMatchObject({ code: "BUSINESS_RULE_ERROR" });

    // Balanced entries across rent, deposit receive, deposit refund, maintenance expense
    const allLines = [
      ...buildRentPaymentLines(3_500_000),
      ...buildDepositReceiveLines(3_500_000),
      ...buildDepositRefundLines(3_500_000),
      ...buildMaintenanceExpenseLines(450_000),
    ];
    const sumDebit = allLines.reduce((s, l) => s + l.debit, 0);
    const sumCredit = allLines.reduce((s, l) => s + l.credit, 0);
    expect(sumDebit).toBe(sumCredit);
    expect(sumDebit).toBe(10_950_000);
  });

  it("maintains totalDebit === totalCredit in general ledger report and exports CSV", async () => {
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue([
              {
                id: "e-1",
                ownerId: "owner-1",
                propertyId: "prop-1",
                entryDate: new Date("2026-12-05T10:00:00Z"),
                entryType: "rent_payment",
                referenceId: "pay-1",
                description: "Thu tiền P.101",
                createdAt: new Date(),
              },
              {
                id: "e-2",
                ownerId: "owner-1",
                propertyId: "prop-1",
                entryDate: new Date("2026-12-06T10:00:00Z"),
                entryType: "maintenance_expense",
                referenceId: "m-1",
                description: "Sửa ống nước P.102",
                createdAt: new Date(),
              },
            ]),
          }),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { id: "l-1", entryId: "e-1", accountCode: "111", accountName: "Tiền mặt / NH", debit: 4_000_000, credit: 0, tenantId: null },
            { id: "l-2", entryId: "e-1", accountCode: "511", accountName: "Doanh thu", debit: 0, credit: 4_000_000, tenantId: null },
            { id: "l-3", entryId: "e-2", accountCode: "642", accountName: "Chi phí bảo trì", debit: 500_000, credit: 0, tenantId: null },
            { id: "l-4", entryId: "e-2", accountCode: "111", accountName: "Tiền mặt / NH", debit: 0, credit: 500_000, tenantId: null },
          ]),
        }),
      });

    const ledger = await getGeneralLedgerReport("owner-1", "owner", {
      from: "2026-12-01",
      to: "2026-12-31",
    });

    expect(ledger.isBalanced).toBe(true);
    expect(ledger.totalDebit).toBe(4_500_000);
    expect(ledger.totalCredit).toBe(4_500_000);

    const csv = buildLedgerCsv(ledger);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("TỔNG CỘNG");
    expect(csv).toContain("4500000");
  });

  it("matches tenant receivables report strictly to unpaid issued and partially paid invoices", async () => {
    mockListInvoices.mockResolvedValue([
      {
        id: "inv-1",
        propertyName: "Nhà A",
        roomNumber: "101",
        tenantName: "Nguyễn Văn A",
        tenantPhone: "0901112222",
        billingPeriodStart: "2026-12-01",
        dueDate: "2026-12-05",
        status: "issued",
        totalAmount: 4_000_000,
        paidAmount: 0,
      },
      {
        id: "inv-2",
        propertyName: "Nhà A",
        roomNumber: "102",
        tenantName: "Trần Thị B",
        tenantPhone: "0903334444",
        billingPeriodStart: "2026-12-01",
        dueDate: "2026-12-10",
        status: "partially_paid",
        totalAmount: 5_000_000,
        paidAmount: 2_000_000,
      },
      {
        id: "inv-paid",
        propertyName: "Nhà A",
        roomNumber: "103",
        tenantName: "Lê Văn C",
        billingPeriodStart: "2026-12-01",
        dueDate: "2026-12-10",
        status: "paid",
        totalAmount: 3_500_000,
        paidAmount: 3_500_000,
      },
    ]);

    const ar = await getTenantReceivablesReport("owner-1", "owner");
    expect(ar.unpaidInvoiceCount).toBe(2);
    expect(ar.totalReceivableVnd).toBe(7_000_000);
    expect(ar.tenants).toHaveLength(2);
  });

  it("reconciles bank webhook transfer description against unpaid invoice and posts ledger entry", async () => {
    // 1. Idempotency check -> not seen
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
    });
    // 2. Candidate invoices
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        innerJoin: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockResolvedValue([
                {
                  invoiceId: "inv-101",
                  totalAmount: 4_000_000,
                  status: "issued",
                  billingPeriodStart: "2026-12-01",
                  roomNumber: "101",
                  propertyId: "prop-1",
                  ownerId: "owner-1",
                  contractId: "c-101",
                },
              ]),
            }),
          }),
        }),
      }),
    });
    // 3. Prior payments
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });
    // 4. Insert payment
    mockDb.insert.mockReturnValueOnce({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: "pay-new" }]),
      }),
    });
    // 5. Update invoice status
    mockDb.update.mockReturnValueOnce({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    });
    // 6. Lookup primary tenant on contract
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([{ tenantId: "tenant-1" }]),
        }),
      }),
    });
    // 7. Insert ledger entry, ledger lines, bank_webhook_logs
    mockDb.insert
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ id: "entry-new" }]),
        }),
      })
      .mockReturnValueOnce({ values: vi.fn().mockResolvedValue(undefined) })
      .mockReturnValueOnce({ values: vi.fn().mockResolvedValue(undefined) });

    const res = await reconcileBankWebhook({
      provider: "sepay",
      transactionRef: "FT26345001",
      transferAmount: 4_000_000,
      transferContent: "TT P101 202612",
    });

    expect(res.status).toBe("reconciled");
    expect(res.matchedInvoiceId).toBe("inv-101");
    expect(res.paymentId).toBe("pay-new");
    expect(res.ledgerEntryId).toBe("entry-new");
  });
});
