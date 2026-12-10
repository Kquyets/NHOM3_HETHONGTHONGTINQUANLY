import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ReminderLogsModal } from "./reminder-logs-modal";

describe("ReminderLogsModal component", () => {
  it("renders accessible dialog with overdue/expiry threshold controls", () => {
    const html = renderToStaticMarkup(<ReminderLogsModal onClose={vi.fn()} />);
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain("Nhắc nợ &amp; Cảnh báo hạn hợp đồng tự động");
    expect(html).toContain("HĐ quá hạn (ngày)");
    expect(html).toContain("Hạn HĐ còn (ngày)");
  });
});
