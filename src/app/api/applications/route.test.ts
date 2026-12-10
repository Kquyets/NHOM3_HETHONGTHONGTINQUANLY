import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireAuthContext, mockListApps, mockSubmitApp, mockReviewApp, mockConvert } =
  vi.hoisted(() => ({
    mockRequireAuthContext: vi.fn(),
    mockListApps: vi.fn(),
    mockSubmitApp: vi.fn(),
    mockReviewApp: vi.fn(),
    mockConvert: vi.fn(),
  }));

vi.mock("../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../modules/applications/application.service", () => ({
  listRentalApplications: mockListApps,
  submitRentalApplication: mockSubmitApp,
  reviewRentalApplication: mockReviewApp,
  convertApplicationToContract: mockConvert,
}));

import { GET as listAppsRoute, POST as submitAppRoute } from "./route";
import { PATCH as reviewAppRoute } from "./[id]/route";
import { POST as convertRoute } from "./[id]/convert-to-contract/route";

describe("/api/applications routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
  });

  it("lists and submits rental applications with 201 status", async () => {
    mockListApps.mockResolvedValue([{ id: "app-1", status: "pending" }]);
    const listRes = await listAppsRoute(new NextRequest("http://localhost/api/applications"));
    expect(listRes.status).toBe(200);

    mockSubmitApp.mockResolvedValue({ id: "app-2", status: "pending" });
    const postRes = await submitAppRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        body: JSON.stringify({
          roomId: "r-1",
          fullName: "Nguyễn Văn A",
          phone: "0901234567",
          desiredMoveInDate: "2026-12-15",
          qrScanned: true,
        }),
      }),
    );
    expect(postRes.status).toBe(201);
    expect(mockSubmitApp).toHaveBeenCalledWith(
      expect.objectContaining({ roomId: "r-1", qrScanned: true }),
    );
  });

  it("reviews application and converts approved application into contract", async () => {
    mockReviewApp.mockResolvedValue({ id: "app-1", status: "approved" });
    const patchRes = await reviewAppRoute(
      new NextRequest("http://localhost/api/applications/app-1", {
        method: "PATCH",
        body: JSON.stringify({ action: "approve", monthlyRent: 3500000 }),
      }),
      { params: Promise.resolve({ id: "app-1" }) },
    );
    expect(patchRes.status).toBe(200);

    mockConvert.mockResolvedValue({ contractId: "contract-new", status: "active" });
    const convRes = await convertRoute(
      new NextRequest("http://localhost/api/applications/app-1/convert-to-contract", { method: "POST" }),
      { params: Promise.resolve({ id: "app-1" }) },
    );
    expect(convRes.status).toBe(201);
    expect(mockConvert).toHaveBeenCalledWith("owner-1", "owner", "app-1");
  });
});
