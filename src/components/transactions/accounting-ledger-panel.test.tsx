import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountingLedgerPanel } from "./accounting-ledger-panel";

describe("AccountingLedgerPanel component", () => {
  it("renders initial double-entry ledger & tenant AR loading shell cleanly", () => {
    const html = renderToStaticMarkup(<AccountingLedgerPanel />);
    expect(html).toContain("Đang tải Sổ cái bút toán kép &amp; Công nợ khách thuê...");
  });
});
