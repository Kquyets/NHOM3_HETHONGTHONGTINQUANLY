import { beforeEach, describe, expect, it, vi } from "vitest";
import { decryptPii, encryptPii, maskNationalId } from "../../lib/crypto/pii";
import { parseCccdQrPayload } from "../../utils/cccd-qr";

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
};

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

import {
  convertApplicationToContract,
  reviewRentalApplication,
  submitRentalApplication,
} from "./application.service";

const OWNER = { userId: "owner-1", role: "owner" };
const ROOM_UUID = "11111111-1111-4111-8111-111111111111";
const APP_UUID = "22222222-2222-4222-8222-222222222222";
const PROP_UUID = "33333333-3333-4333-8333-333333333333";

function chainSelect(rows: unknown[]) {
  return {
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockResolvedValue(rows),
    limit: vi.fn().mockResolvedValue(rows),
  };
}

describe("CCCD QR parser, PII encryption, and online rental applications (STT 12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("parses Vietnam chip-based CCCD QR code payload accurately", () => {
    const sampleQr =
      "001200012345|013456789|NGUYEN VAN MINH|15081998|Nam|Phường Dịch Vọng Hậu, Cầu Giấy, Hà Nội|12052021";
    const parsed = parseCccdQrPayload(sampleQr);

    expect(parsed).toEqual({
      nationalId: "001200012345",
      legacyCmnd: "013456789",
      fullName: "NGUYEN VAN MINH",
      birthDate: "1998-08-15",
      gender: "Nam",
      permanentAddress: "Phường Dịch Vọng Hậu, Cầu Giấy, Hà Nội",
      issueDate: "2021-05-12",
    });

    expect(parseCccdQrPayload("invalid-qr-text")).toBeNull();
  });

  it("encrypts national ID with AES-256-GCM and masks it in responses", () => {
    const rawId = "001200012345";
    const encrypted = encryptPii(rawId);

    expect(encrypted).toBeTruthy();
    expect(encrypted).not.toContain(rawId);
    expect(encrypted?.startsWith("enc:v1:")).toBe(true);
    expect(decryptPii(encrypted)).toBe(rawId);
    expect(maskNationalId(encrypted)).toBe("********2345");
    expect(maskNationalId(rawId)).toBe("********2345");
  });

  it("submits application with encrypted CCCD and never exposes raw CCCD", async () => {
    mockDb.select.mockReturnValueOnce(
      chainSelect([
        {
          roomId: ROOM_UUID,
          roomNumber: "202",
          monthlyRent: 4_000_000,
          propertyId: PROP_UUID,
          propertyName: "Nhà trọ Cầu Giấy",
          ownerId: OWNER.userId,
        },
      ]),
    );

    let insertedNationalIdEncrypted = "";
    mockDb.insert
      .mockImplementationOnce(() => ({
        values: vi.fn((vals: { nationalIdEncrypted: string }) => {
          insertedNationalIdEncrypted = vals.nationalIdEncrypted;
          return {
            returning: vi.fn().mockResolvedValue([
              {
                id: APP_UUID,
                roomId: ROOM_UUID,
                propertyId: PROP_UUID,
                userId: null,
                fullName: "NGUYEN VAN MINH",
                phone: "0912345678",
                email: "minh@example.com",
                nationalIdEncrypted: vals.nationalIdEncrypted,
                birthDate: "1998-08-15",
                permanentAddress: "Cầu Giấy, Hà Nội",
                desiredMoveInDate: "2026-12-15",
                desiredEndDate: null,
                occupantsCount: 1,
                notes: null,
                qrScanned: true,
                status: "pending",
                rejectionReason: null,
                convertedContractId: null,
                createdAt: new Date("2026-12-09T10:00:00Z"),
              },
            ]),
          };
        }),
      }))
      .mockImplementationOnce(() => ({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([]),
        }),
      }));

    const dto = await submitRentalApplication({
      roomId: ROOM_UUID,
      fullName: "NGUYEN VAN MINH",
      phone: "0912345678",
      email: "minh@example.com",
      nationalId: "001200012345",
      birthDate: "1998-08-15",
      permanentAddress: "Cầu Giấy, Hà Nội",
      desiredMoveInDate: "2026-12-15",
      qrScanned: true,
    });

    expect(insertedNationalIdEncrypted.startsWith("enc:v1:")).toBe(true);
    expect(dto.maskedNationalId).toBe("********2345");
    expect(JSON.stringify(dto)).not.toContain("001200012345");
  });

  it("approves application and converts directly into contract without re-entering data", async () => {
    const encryptedCccd = encryptPii("001200012345")!;
    const approvedRow = {
      id: APP_UUID,
      roomId: ROOM_UUID,
      propertyId: PROP_UUID,
      roomNumber: "202",
      propertyName: "Nhà trọ Cầu Giấy",
      monthlyRent: 4_000_000,
      userId: null,
      fullName: "NGUYEN VAN MINH",
      phone: "0912345678",
      email: "minh@example.com",
      nationalIdEncrypted: encryptedCccd,
      birthDate: "1998-08-15",
      permanentAddress: "Cầu Giấy, Hà Nội",
      desiredMoveInDate: "2026-12-15",
      desiredEndDate: "2027-12-15",
      occupantsCount: 2,
      notes: null,
      qrScanned: true,
      status: "approved",
      rejectionReason: null,
      convertedContractId: null,
      createdAt: new Date(),
    };

    // Review call
    mockDb.select.mockReturnValueOnce(
      chainSelect([{ ...approvedRow, status: "pending" }]),
    );
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    });

    const approved = await reviewRentalApplication(
      OWNER.userId,
      OWNER.role,
      APP_UUID,
      "approved",
    );
    expect(approved.status).toBe("approved");

    // Convert call: list -> app -> room -> insert tenant -> insert contract -> insert contractTenants -> update app
    mockDb.select
      .mockReturnValueOnce(chainSelect([approvedRow]))
      .mockReturnValueOnce(chainSelect([approvedRow]))
      .mockReturnValueOnce(chainSelect([{ id: ROOM_UUID, monthlyRent: 4_000_000, roomNumber: "202" }]));

    const tenantInsertPayload: Array<Record<string, unknown>> = [];
    const contractInsertPayload: Array<Record<string, unknown>> = [];

    mockDb.insert
      .mockImplementationOnce(() => ({
        values: vi.fn((vals: Record<string, unknown>) => {
          tenantInsertPayload.push(vals);
          return { returning: vi.fn().mockResolvedValue([{ id: "new-tenant-1" }]) };
        }),
      }))
      .mockImplementationOnce(() => ({
        values: vi.fn((vals: Record<string, unknown>) => {
          contractInsertPayload.push(vals);
          return { returning: vi.fn().mockResolvedValue([{ id: "new-contract-1" }]) };
        }),
      }))
      .mockImplementationOnce(() => ({
        values: vi.fn().mockResolvedValue(undefined),
      }));

    const converted = await convertApplicationToContract(OWNER.userId, OWNER.role, APP_UUID);

    expect(converted.contractId).toBe("new-contract-1");
    expect(converted.tenantId).toBe("new-tenant-1");
    expect(converted.application.status).toBe("converted");
    expect(tenantInsertPayload[0]).toMatchObject({
      fullName: "NGUYEN VAN MINH",
      phone: "0912345678",
      birthDate: "1998-08-15",
      hometown: "Cầu Giấy, Hà Nội",
      nationalIdEncrypted: encryptedCccd,
    });
    expect(contractInsertPayload[0]).toMatchObject({
      roomId: ROOM_UUID,
      startDate: "2026-12-15",
      endDate: "2027-12-15",
      monthlyRentSnapshot: 4_000_000,
      depositSnapshot: 4_000_000,
    });
  });
});
