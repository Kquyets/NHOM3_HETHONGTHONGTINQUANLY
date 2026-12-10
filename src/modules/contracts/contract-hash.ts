import { createHash } from "node:crypto";

export interface CanonicalContractInput {
  id: string;
  roomId: string;
  startDate: string;
  endDate?: string | null;
  monthlyRentSnapshot: number;
  depositSnapshot: number;
  paymentCycleMonths?: number | null;
  handoverInventory?: string | null;
  tenantIds?: string[];
  version?: number | null;
}

export interface ContractSignatureHashRecord {
  contractHash: string;
  contractVersion: number;
}

export interface ContractIntegrityReport {
  status: "unsigned" | "verified" | "tampered";
  hashMismatch: boolean;
  currentHash: string;
  sealedHash: string | null;
  message: string;
}

/**
 * Compute deterministic SHA-256 hash over core contractual terms and assigned tenants.
 */
export function computeContractContentHash(contract: CanonicalContractInput): string {
  const normalizedPayload = {
    id: contract.id,
    roomId: contract.roomId,
    startDate: contract.startDate,
    endDate: contract.endDate ?? null,
    monthlyRentSnapshot: Number(contract.monthlyRentSnapshot),
    depositSnapshot: Number(contract.depositSnapshot),
    paymentCycleMonths: Number(contract.paymentCycleMonths ?? 1),
    handoverInventory: contract.handoverInventory ?? null,
    tenantIds: [...(contract.tenantIds ?? [])].sort(),
    version: Number(contract.version ?? 1),
  };

  return createHash("sha256")
    .update(JSON.stringify(normalizedPayload))
    .digest("hex");
}

/**
 * Verify contract integrity against stored sealed contentHash and recorded signature hashes.
 */
export function verifyContractIntegrity(
  contract: CanonicalContractInput & { contentHash?: string | null },
  signatures: ContractSignatureHashRecord[] = [],
): ContractIntegrityReport {
  const currentHash = computeContractContentHash(contract);
  const sealedHash = contract.contentHash ?? signatures[0]?.contractHash ?? null;

  if (!sealedHash && signatures.length === 0) {
    return {
      status: "unsigned",
      hashMismatch: false,
      currentHash,
      sealedHash: null,
      message: "Hợp đồng chưa có chữ ký điện tử.",
    };
  }

  const versionMatchedSigs = signatures.filter(
    (s) => s.contractVersion === Number(contract.version ?? 1),
  );
  const sigMismatch =
    versionMatchedSigs.some((s) => s.contractHash !== currentHash) ||
    (signatures.length > 0 && signatures.every((s) => s.contractHash !== currentHash));
  const sealedMismatch = Boolean(sealedHash && sealedHash !== currentHash);

  if (sealedMismatch || sigMismatch) {
    return {
      status: "tampered",
      hashMismatch: true,
      currentHash,
      sealedHash,
      message:
        "CẢNH BÁO: Nội dung hợp đồng đã bị thay đổi sau khi ký (mã băm SHA-256 sai lệch).",
    };
  }

  return {
    status: "verified",
    hashMismatch: false,
    currentHash,
    sealedHash: sealedHash ?? currentHash,
    message: "Toàn vẹn dữ liệu hợp đồng được xác thực bằng SHA-256.",
  };
}
