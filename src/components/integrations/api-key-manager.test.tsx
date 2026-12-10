import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApiKeyManager } from "./api-key-manager";

describe("ApiKeyManager component", () => {
  it("renders scoped permission checkboxes and API key creation form", () => {
    const html = renderToStaticMarkup(<ApiKeyManager />);
    expect(html).toContain("Tạo API Key mới");
    expect(html).toContain("invoices:read");
    expect(html).toContain("rooms:read");
    expect(html).toContain("contracts:read");
    expect(html).toContain("tenants:read");
    expect(html).toContain("maintenance:read");
    expect(html).toContain("stats:read");
    expect(html).toContain("Tạo API Key");
  });
});
