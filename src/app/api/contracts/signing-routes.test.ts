import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  mockRequireAuthContext,
  mockGetSummary,
  mockSignWithOtp,
  mockBumpVersion,
  mockRequestOtp,
  mockGeneratePdf,
} = vi.hoisted(() => ({
  mockRequireAuthContext: vi.fn(),
  mockGetSummary: vi.fn(),
  mockSignWithOtp: vi.fn(),
  mockBumpVersion: vi.fn(),
  mockRequestOtp: vi.fn(),
  mockGeneratePdf: vi.fn(),
}));

vi.mock("../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../modules/contracts/contract-signing.service", () => ({
  getContractSigningSummary: mockGetSummary,
  signContractWithOtp: mockSignWithOtp,
  bumpContractVersionForResign: mockBumpVersion,
  requestContractSigningOtp: mockRequestOtp,
}));

vi.mock("../../../modules/contracts/contract-pdf.service", () => ({
  generateContractPdf: mockGeneratePdf,
}));

import { GET as getSignSummary, POST as postSign } from "./[contractId]/sign/route";
import { POST as postSignOtp } from "./[contractId]/sign/otp/route";
import { GET as getContractPdf } from "./[contractId]/pdf/route";

describe("/api/contracts/[contractId]/sign, otp & pdf routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
  });

  it("handles signing summary, OTP signing, and version bump", async () => {
    mockGetSummary.mockResolvedValue({ status: "verified" });
    const getRes = await getSignSummary(
      new NextRequest("http://localhost/api/contracts/c-1/sign"),
      { params: Promise.resolve({ contractId: "c-1" }) },
    );
    expect(getRes.status).toBe(200);

    mockBumpVersion.mockResolvedValue({ version: 2 });
    const bumpRes = await postSign(
      new NextRequest("http://localhost/api/contracts/c-1/sign", {
        method: "POST",
        body: JSON.stringify({ action: "bump-version" }),
      }),
      { params: Promise.resolve({ contractId: "c-1" }) },
    );
    expect(bumpRes.status).toBe(200);
    expect(mockBumpVersion).toHaveBeenCalledWith("owner-1", "owner", "c-1");

    mockSignWithOtp.mockResolvedValue({ status: "verified" });
    const signRes = await postSign(
      new NextRequest("http://localhost/api/contracts/c-1/sign", {
        method: "POST",
        body: JSON.stringify({ otpCode: "123456", signatureDataUrl: "data:image/png;base64,AAA" }),
      }),
      { params: Promise.resolve({ contractId: "c-1" }) },
    );
    expect(signRes.status).toBe(200);
  });

  it("requests OTP via email/sms and downloads PDF attachment", async () => {
    mockRequestOtp.mockResolvedValue({ sent: true, channel: "sms" });
    const otpRes = await postSignOtp(
      new NextRequest("http://localhost/api/contracts/c-1/sign/otp", {
        method: "POST",
        body: JSON.stringify({ channel: "sms" }),
      }),
      { params: Promise.resolve({ contractId: "c-1" }) },
    );
    expect(otpRes.status).toBe(200);
    expect(mockRequestOtp).toHaveBeenCalledWith("owner-1", "owner", "c-1", "sms", expect.any(String));

    mockGeneratePdf.mockResolvedValue({
      pdfBytes: new Uint8Array([37, 80, 68, 70]),
      filename: "hop-dong-c-1.pdf",
    });
    const pdfRes = await getContractPdf(
      new NextRequest("http://localhost/api/contracts/c-1/pdf"),
      { params: Promise.resolve({ contractId: "c-1" }) },
    );
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get("content-type")).toBe("application/pdf");
    expect(pdfRes.headers.get("content-disposition")).toContain("hop-dong-c-1.pdf");
  });
});
