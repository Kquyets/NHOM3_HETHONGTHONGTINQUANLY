import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TaxReportPanel } from "./tax-report-panel";

describe("TaxReportPanel component", () => {
  it("renders year/quarter/property filters, CSV export CTA, and loading state", () => {
    const html = renderToStaticMarkup(
      <TaxReportPanel properties={[{ id: "p-1", name: "Nhà trọ An Cư" }]} />,
    );
    expect(html).toContain("Chọn năm tính thuế");
    expect(html).toContain("Chọn quý kê khai");
    expect(html).toContain("Nhà trọ An Cư");
    expect(html).toContain("Xuất Excel tờ khai 01/BĐS");
    expect(html).toContain("Đang tổng hợp số liệu từ hóa đơn đã thu...");
  });
});
