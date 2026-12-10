import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDb, mockListProperties } = vi.hoisted(() => ({
  mockDb: {
    select: vi.fn(),
    insert: vi.fn(),
  },
  mockListProperties: vi.fn(),
}));

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

vi.mock("../properties/property.service", () => ({
  listProperties: mockListProperties,
}));

import { buildTaxReportCsv, generateRentalTaxReport } from "./tax-report.service";

function mockConfigAndPayments(
  configRow: Record<string, unknown> | null,
  paymentRows: Array<Record<string, unknown>>,
) {
  // 1st select: getTaxConfig -> limit
  mockDb.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue(configRow ? [configRow] : []),
      }),
    }),
  });
  // 2nd select: payments query (4 innerJoins + where)
  mockDb.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValue({
      innerJoin: vi.fn().mockReturnValue({
        innerJoin: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockResolvedValue(paymentRows),
            }),
          }),
        }),
      }),
    }),
  });
}

describe("STT 9 Rental Tax Declaration Report (01/BĐS)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListProperties.mockResolvedValue([
      { id: "prop-1", ownerId: "owner-1", name: "Nhà A" },
    ]);
  });

  const samplePayments = [
    {
      paymentId: "pay-1",
      invoiceId: "inv-1",
      invoiceStatus: "paid",
      invoiceTotalVnd: 80_000_000,
      billingPeriodStart: "2026-02-01",
      paidAmountVnd: 80_000_000,
      paidAt: new Date("2026-02-10T09:00:00Z"),
      method: "bank_transfer",
      propertyId: "prop-1",
      propertyName: "Nhà A",
      roomNumber: "101",
    },
    {
      paymentId: "pay-2",
      invoiceId: "inv-2",
      invoiceStatus: "paid",
      invoiceTotalVnd: 100_000_000,
      billingPeriodStart: "2026-05-01",
      paidAmountVnd: 100_000_000,
      paidAt: new Date("2026-05-10T09:00:00Z"),
      method: "bank_transfer",
      propertyId: "prop-1",
      propertyName: "Nhà A",
      roomNumber: "102",
    },
    {
      // Cancelled invoice must NOT be counted
      paymentId: "pay-cancelled",
      invoiceId: "inv-3",
      invoiceStatus: "cancelled",
      invoiceTotalVnd: 50_000_000,
      billingPeriodStart: "2026-06-01",
      paidAmountVnd: 50_000_000,
      paidAt: new Date("2026-06-10T09:00:00Z"),
      method: "cash",
      propertyId: "prop-1",
      propertyName: "Nhà A",
      roomNumber: "103",
    },
  ];

  it("matches collected invoice payment totals and skips tax below default 500M threshold", async () => {
    mockConfigAndPayments(null, samplePayments);

    const report = await generateRentalTaxReport("owner-1", "owner", { taxYear: 2026 });

    expect(report.annualCollectedRevenueVnd).toBe(180_000_000);
    expect(report.matchedPaymentCount).toBe(2);
    expect(report.exceedsThreshold).toBe(false);
    expect(report.totalTaxPayableVnd).toBe(0);
  });

  it("applies DB-configured threshold and tax rates dynamically without code changes", async () => {
    // Same payments (180M total), now DB configures threshold = 100M, VAT 5%, PIT 5%
    mockConfigAndPayments(
      {
        id: "cfg-1",
        ownerId: "owner-1",
        taxYear: 2026,
        annualThresholdVnd: 100_000_000,
        vatRatePercent: "5.00",
        pitRatePercent: "5.00",
        warningRatioPercent: 85,
        declarationFormCode: "01/BĐS",
        policyNote: "Custom threshold",
        updatedAt: new Date(),
      },
      samplePayments,
    );

    const report = await generateRentalTaxReport("owner-1", "owner", { taxYear: 2026 });

    expect(report.annualCollectedRevenueVnd).toBe(180_000_000);
    expect(report.exceedsThreshold).toBe(true);
    expect(report.taxableRevenueVnd).toBe(180_000_000);
    expect(report.vatAmountVnd).toBe(9_000_000);
    expect(report.pitAmountVnd).toBe(9_000_000);
    expect(report.totalTaxPayableVnd).toBe(18_000_000);

    const csv = buildTaxReportCsv(report);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("01/BĐS");
    expect(csv).toContain("180000000");
    expect(csv).toContain("18000000");
  });

  it("triggers nearThresholdWarning when annual collected revenue reaches warningRatioPercent", async () => {
    // 180M collected with 200M threshold (90% >= 85% default) -> near warning, not exceeding
    mockConfigAndPayments(
      {
        id: "cfg-2",
        ownerId: "owner-1",
        taxYear: 2026,
        annualThresholdVnd: 200_000_000,
        vatRatePercent: "5.00",
        pitRatePercent: "5.00",
        warningRatioPercent: 85,
        declarationFormCode: "01/BĐS",
        policyNote: null,
        updatedAt: new Date(),
      },
      samplePayments,
    );

    const report = await generateRentalTaxReport("owner-1", "owner", { taxYear: 2026 });

    expect(report.thresholdProgressPercent).toBe(90);
    expect(report.nearThresholdWarning).toBe(true);
    expect(report.exceedsThreshold).toBe(false);
    expect(report.warningMessage).toContain("90%");
  });
});
