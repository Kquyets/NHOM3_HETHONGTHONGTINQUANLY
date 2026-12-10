import { describe, expect, it } from "vitest";
import { computeContractContentHash, verifyContractIntegrity } from "./contract-hash";

const baseContract = {
  id: "contract-101",
  roomId: "room-101",
  startDate: "2026-01-01",
  endDate: "2026-12-31",
  monthlyRentSnapshot: 3_500_000,
  depositSnapshot: 3_500_000,
  paymentCycleMonths: 1,
  handoverInventory: "1 máy lạnh, 1 giường",
  tenantIds: ["t-2", "t-1"],
  version: 1,
};

describe("E-Contract SHA-256 Canonical Hash & Integrity Verification", () => {
  it("produces deterministic SHA-256 hash independent of tenantId ordering", () => {
    const h1 = computeContractContentHash(baseContract);
    const h2 = computeContractContentHash({ ...baseContract, tenantIds: ["t-1", "t-2"] });
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });

  it("reports unsigned when neither sealed hash nor signatures exist", () => {
    const report = verifyContractIntegrity(baseContract, []);
    expect(report.status).toBe("unsigned");
    expect(report.hashMismatch).toBe(false);
  });

  it("verifies untampered signed contract and detects post-sign rent modification", () => {
    const sealed = computeContractContentHash(baseContract);
    const verified = verifyContractIntegrity(
      { ...baseContract, contentHash: sealed },
      [{ contractHash: sealed, contractVersion: 1 }],
    );
    expect(verified.status).toBe("verified");
    expect(verified.hashMismatch).toBe(false);

    const tampered = verifyContractIntegrity(
      { ...baseContract, monthlyRentSnapshot: 4_000_000, contentHash: sealed },
      [{ contractHash: sealed, contractVersion: 1 }],
    );
    expect(tampered.status).toBe("tampered");
    expect(tampered.hashMismatch).toBe(true);
    expect(tampered.message).toContain("SHA-256");
  });
});
