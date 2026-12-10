import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireAuthContext, mockGenerateReport, mockUpsertConfig, mockBuildCsv } = vi.hoisted(
  () => ({
    mockRequireAuthContext: vi.fn(),
    mockGenerateReport: vi.fn(),
    mockUpsertConfig: vi.fn(),
    mockBuildCsv: vi.fn(),
  }),
);

vi.mock("../../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../../modules/finance/tax-report.service", () => ({
  generateRentalTaxReport: mockGenerateReport,
  upsertTaxConfig: mockUpsertConfig,
  buildTaxReportCsv: mockBuildCsv,
}));

import { GET as getTaxReport, PUT as putTaxConfig } from "./route";
import { GET as exportTaxCsv } from "./export/route";

describe("/api/finance/tax-report routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
  });

  it("parses year, quarter, and propertyId query params on GET", async () => {
    mockGenerateReport.mockResolvedValue({ taxYear: 2026, quarter: 2, totalTaxPayableVnd: 0 });
    const req = new NextRequest(
      "http://localhost/api/finance/tax-report?taxYear=2026&quarter=2&propertyId=prop-1",
    );
    const res = await getTaxReport(req);
    expect(res.status).toBe(200);
    expect(mockGenerateReport).toHaveBeenCalledWith("owner-1", "owner", {
      taxYear: 2026,
      quarter: 2,
      propertyId: "prop-1",
    });
  });

  it("updates dynamic tax config via PUT", async () => {
    mockUpsertConfig.mockResolvedValue({ annualThresholdVnd: 100_000_000, taxYear: 2026 });
    const req = new NextRequest("http://localhost/api/finance/tax-report", {
      method: "PUT",
      body: JSON.stringify({
        taxYear: 2026,
        annualThresholdVnd: 100_000_000,
        vatRatePercent: 5,
        pitRatePercent: 5,
      }),
    });
    const res = await putTaxConfig(req);
    expect(res.status).toBe(200);
    expect(mockUpsertConfig).toHaveBeenCalledWith(
      "owner-1",
      "owner",
      expect.objectContaining({ taxYear: 2026, annualThresholdVnd: 100_000_000 }),
    );
  });

  it("exports UTF-8 CSV attachment with 01/BDS filename", async () => {
    mockGenerateReport.mockResolvedValue({ taxYear: 2026, quarter: 1 });
    mockBuildCsv.mockReturnValue("\uFEFFheader,value\n01/BDS,100");
    const req = new NextRequest("http://localhost/api/finance/tax-report/export?taxYear=2026&quarter=1");
    const res = await exportTaxCsv(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toContain("to-khai-01-BDS-2026-Q1.csv");
    expect(await res.text()).toContain("01/BDS");
  });
});
