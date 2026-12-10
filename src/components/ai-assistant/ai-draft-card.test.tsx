import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AiDraftCard } from "./ai-draft-card";
import type { AiActionDraftDto } from "../../modules/ai/ai-agent.service";

const baseDraft: AiActionDraftDto = {
  id: "draft-1",
  actionType: "draft_monthly_invoices",
  prompt: "lập hóa đơn tháng 12 cho nhà A",
  previewSummary: "Bản nháp lập 4 hóa đơn tháng 12/2026 cho Nhà A.",
  previewPayload: {},
  status: "pending_approval",
  executionResult: null,
  approvedAt: null,
  createdAt: "2026-12-10T10:00:00Z",
};

describe("AiDraftCard component", () => {
  it("renders approval and rejection controls when draft is pending_approval", () => {
    const html = renderToStaticMarkup(<AiDraftCard draft={baseDraft} />);
    expect(html).toContain("Chờ duyệt");
    expect(html).toContain("Phê duyệt &amp; Thực thi");
    expect(html).toContain("Từ chối");
    expect(html).toContain("Bản nháp lập 4 hóa đơn tháng 12/2026 cho Nhà A.");
  });

  it("renders execution result and hides action buttons once executed", () => {
    const html = renderToStaticMarkup(
      <AiDraftCard
        draft={{
          ...baseDraft,
          status: "executed",
          executionResult: { generatedCount: 4, skippedCount: 0 },
        }}
      />,
    );
    expect(html).toContain("Đã thực thi");
    expect(html).toContain("generatedCount");
    expect(html).not.toContain("Phê duyệt &amp; Thực thi");
  });

  it("renders rejected badge cleanly when cancelled by landlord", () => {
    const html = renderToStaticMarkup(
      <AiDraftCard draft={{ ...baseDraft, status: "rejected" }} />,
    );
    expect(html).toContain("Đã từ chối");
    expect(html).not.toContain("Từ chối</button>");
  });
});
