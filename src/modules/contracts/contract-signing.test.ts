import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  computeContractContentHash,
  verifyContractIntegrity,
} from "./contract-hash";
import { buildSignedContractPdfBytes } from "./contract-pdf.service";
import { maskOtpDestination } from "./contract-signing.service";

// 1x1 transparent PNG
const SAMPLE_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("contract electronic signing & SHA-256 verification", () => {
  const baseContract = {
    id: "11111111-1111-4111-8111-111111111111",
    roomId: "22222222-2222-4222-8222-222222222222",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    monthlyRentSnapshot: 3_500_000,
    depositSnapshot: 7_000_000,
    paymentCycleMonths: 1,
    handoverInventory: "1 giường, 1 tủ lạnh, 1 điều hòa",
    tenantIds: ["tenant-b", "tenant-a"],
    version: 1,
  };

  it("produces deterministic SHA-256 hashes regardless of tenantIds order", () => {
    const hash1 = computeContractContentHash(baseContract);
    const hash2 = computeContractContentHash({
      ...baseContract,
      tenantIds: ["tenant-a", "tenant-b"],
    });

    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
    expect(hash1).toBe(hash2);
  });

  it("verifies integrity cleanly when contract matches sealed hash", () => {
    const sealedHash = computeContractContentHash(baseContract);
    const report = verifyContractIntegrity(
      { ...baseContract, contentHash: sealedHash },
      [{ contractHash: sealedHash, contractVersion: 1 }],
    );

    expect(report.status).toBe("verified");
    expect(report.hashMismatch).toBe(false);
    expect(report.currentHash).toBe(sealedHash);
    expect(report.sealedHash).toBe(sealedHash);
  });

  it("alerts SHA-256 hash mismatch when contract terms are modified after signing", () => {
    const sealedHash = computeContractContentHash(baseContract);

    const tamperedReport = verifyContractIntegrity(
      {
        ...baseContract,
        monthlyRentSnapshot: 4_200_000, // altered rent after signing!
        contentHash: sealedHash,
      },
      [{ contractHash: sealedHash, contractVersion: 1 }],
    );

    expect(tamperedReport.status).toBe("tampered");
    expect(tamperedReport.hashMismatch).toBe(true);
    expect(tamperedReport.currentHash).not.toBe(sealedHash);
    expect(tamperedReport.message).toContain("SHA-256");

    const inventoryTamper = verifyContractIntegrity(
      {
        ...baseContract,
        handoverInventory: "1 giường (đã sửa)",
        contentHash: sealedHash,
      },
      [{ contractHash: sealedHash, contractVersion: 1 }],
    );
    expect(inventoryTamper.hashMismatch).toBe(true);
  });

  it("masks email and SMS OTP destinations", () => {
    expect(maskOtpDestination("email", "nguyenvana@example.com")).toBe("ng***@example.com");
    expect(maskOtpDestination("sms", "0912345678")).toBe("*******678");
  });

  it("generates a multi-page signed PDF with signature verification page and embedded PNGs", async () => {
    const sealedHash = computeContractContentHash(baseContract);
    const summary = {
      contractId: baseContract.id,
      contractVersion: 1,
      signerRole: "landlord" as const,
      canSignCurrentRole: false,
      integrity: verifyContractIntegrity(
        { ...baseContract, contentHash: sealedHash },
        [{ contractHash: sealedHash, contractVersion: 1 }],
      ),
      signatures: [
        {
          id: "sig-landlord",
          contractId: baseContract.id,
          contractVersion: 1,
          signerRole: "landlord" as const,
          signerName: "Nguyễn Văn Chủ",
          signerContact: "chutro@example.com",
          otpChannel: "email" as const,
          signatureDataUrl: SAMPLE_PNG_DATA_URL,
          contractHash: sealedHash,
          otpVerified: true,
          ipAddress: "127.0.0.1",
          userAgent: "Mobile Safari",
          signedAt: "2026-01-01T10:00:00.000Z",
        },
        {
          id: "sig-tenant",
          contractId: baseContract.id,
          contractVersion: 1,
          signerRole: "tenant" as const,
          signerName: "Trần Thị Thuê",
          signerContact: "0912345678",
          otpChannel: "sms" as const,
          signatureDataUrl: SAMPLE_PNG_DATA_URL,
          contractHash: sealedHash,
          otpVerified: true,
          ipAddress: "192.168.1.25",
          userAgent: "Chrome Mobile",
          signedAt: "2026-01-01T10:05:00.000Z",
        },
      ],
      hasLandlordSigned: true,
      hasTenantSigned: true,
    };

    const ctx = {
      contract: {
        ...baseContract,
        roomNumber: "101",
        propertyId: "prop-1",
        propertyName: "Nhà trọ HManagers",
        propertyAddress: "123 Cầu Giấy, Hà Nội",
        ownerId: "owner-1",
        status: "active",
        contentHash: sealedHash,
        lastSignedAt: new Date("2026-01-01T10:05:00.000Z"),
      },
      tenants: [
        {
          id: "tenant-a",
          fullName: "Trần Thị Thuê",
          phone: "0912345678",
          citizenId: "001200012345",
          userId: "user-tenant",
        },
      ],
      landlord: {
        id: "owner-1",
        fullName: "Nguyễn Văn Chủ",
        email: "chutro@example.com",
        phone: "0988888888",
      },
      currentUser: {
        id: "owner-1",
        role: "owner",
        fullName: "Nguyễn Văn Chủ",
        email: "chutro@example.com",
        phone: "0988888888",
      },
      signerRole: "landlord" as const,
    };

    const pdfBytes = await buildSignedContractPdfBytes(ctx, summary);
    expect(pdfBytes.byteLength).toBeGreaterThan(500);

    const parsed = await PDFDocument.load(pdfBytes);
    expect(parsed.getPageCount()).toBe(2);
  });
});
