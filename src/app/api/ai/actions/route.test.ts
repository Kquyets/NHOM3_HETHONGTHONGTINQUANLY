import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireAuthContext, mockListHistory, mockApprove, mockReject } = vi.hoisted(() => ({
  mockRequireAuthContext: vi.fn(),
  mockListHistory: vi.fn(),
  mockApprove: vi.fn(),
  mockReject: vi.fn(),
}));

vi.mock("../../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../../modules/ai/ai-agent.service", () => ({
  listAiActionHistory: mockListHistory,
  approveAiActionDraft: mockApprove,
  rejectAiActionDraft: mockReject,
}));

import { GET as getActions } from "./route";
import { POST as approveDraft } from "./[draftId]/approve/route";
import { POST as rejectDraft } from "./[draftId]/reject/route";

describe("/api/ai/actions routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
  });

  it("blocks tenants from viewing AI agent action history", async () => {
    mockRequireAuthContext.mockResolvedValue({ userId: "tenant-1", role: "tenant" });
    const res = await getActions(new NextRequest("http://localhost/api/ai/actions"));
    expect(res.status).toBe(403);
  });

  it("returns AI draft & audit history for staff", async () => {
    mockListHistory.mockResolvedValue({ drafts: [], logs: [] });
    const res = await getActions(new NextRequest("http://localhost/api/ai/actions"));
    expect(res.status).toBe(200);
    expect(mockListHistory).toHaveBeenCalledWith("owner-1");
  });

  it("approves and rejects draft IDs via POST", async () => {
    mockApprove.mockResolvedValue({ id: "d-1", status: "executed" });
    const approveRes = await approveDraft(
      new NextRequest("http://localhost/api/ai/actions/d-1/approve", { method: "POST" }),
      { params: Promise.resolve({ draftId: "d-1" }) },
    );
    expect(approveRes.status).toBe(200);
    expect(mockApprove).toHaveBeenCalledWith("owner-1", "owner", "d-1");

    mockReject.mockResolvedValue({ id: "d-2", status: "rejected" });
    const rejectRes = await rejectDraft(
      new NextRequest("http://localhost/api/ai/actions/d-2/reject", {
        method: "POST",
        body: JSON.stringify({ reason: "Sai tháng" }),
      }),
      { params: Promise.resolve({ draftId: "d-2" }) },
    );
    expect(rejectRes.status).toBe(200);
    expect(mockReject).toHaveBeenCalledWith("owner-1", "owner", "d-2", "Sai tháng");
  });
});
