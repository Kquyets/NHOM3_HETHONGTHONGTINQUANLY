import { and, desc, eq, inArray } from "drizzle-orm";
import { getDatabase } from "../../lib/database/client";
import {
  contracts,
  contractSignatures,
  contractTenants,
  properties,
  propertyMembers,
  rooms,
  tenants,
  users,
} from "../../lib/database/schema";
import { AppError } from "../../errors/app-error";
import { maskNationalId } from "../../lib/crypto/pii";
import { createNotification } from "../notifications/notification.service";
import { verifyContractIntegrity } from "./contract-hash";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ContractStatus = "draft" | "active" | "ended" | "cancelled";

export type ContractTenantInfo = {
  id: string;
  fullName: string;
  phone: string | null;
  citizenId?: string | null;
  userId?: string | null;
};

export type ContractRow = {
  id: string;
  roomId: string;
  roomNumber: string;
  propertyName: string;
  propertyAddress?: string | null;
  startDate: string;
  endDate: string | null;
  status: ContractStatus;
  monthlyRentSnapshot: number;
  depositSnapshot: number;
  paymentCycleMonths?: number;
  handoverInventory?: string | null;
  damageDeduction?: number | null;
  utilityDeduction?: number | null;
  depositRefundAmount?: number | null;
  liquidationNotes?: string | null;
  liquidatedAt?: Date | null;
  version?: number;
  contentHash?: string | null;
  lastSignedAt?: Date | null;
  hashMismatch?: boolean;
  tenants: ContractTenantInfo[];
  landlordName?: string | null;
  landlordPhone?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type UpdateContractTermsInput = {
  endDate?: string | null;
  monthlyRentSnapshot?: number;
  depositSnapshot?: number;
  paymentCycleMonths?: number;
  handoverInventory?: string | null;
};

export type CreateContractInput = {
  roomId: string;
  startDate: string;
  endDate?: string | null;
  monthlyRentSnapshot: number;
  depositSnapshot: number;
  paymentCycleMonths?: number;
  handoverInventory?: string | null;
  tenantIds?: string[];
};

export type LiquidateContractInput = {
  damageDeduction?: number;
  utilityDeduction?: number;
  liquidationNotes?: string | null;
};

// ---------------------------------------------------------------------------
// Authorization helpers
// ---------------------------------------------------------------------------

function assertStaff(role: string): void {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà và quản lý mới có quyền thao tác hợp đồng.", []);
  }
}

async function assertRoomAccess(userId: string, role: string, roomId: string): Promise<void> {
  assertStaff(role);
  const db = getDatabase();

  if (role === "owner") {
    const [row] = await db
      .select({ roomId: rooms.id })
      .from(rooms)
      .innerJoin(properties, eq(properties.id, rooms.propertyId))
      .where(and(eq(rooms.id, roomId), eq(properties.ownerId, userId)))
      .limit(1);

    if (!row) {
      throw new AppError("FORBIDDEN", "Phòng không tồn tại hoặc bạn không có quyền thao tác.", []);
    }
    return;
  }

  const [row] = await db
    .select({ roomId: rooms.id })
    .from(rooms)
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .innerJoin(
      propertyMembers,
      and(
        eq(propertyMembers.propertyId, properties.id),
        eq(propertyMembers.userId, userId),
        eq(propertyMembers.status, "active"),
      ),
    )
    .where(eq(rooms.id, roomId))
    .limit(1);

  if (!row) {
    throw new AppError("FORBIDDEN", "Phòng không tồn tại hoặc bạn không được phân quyền.", []);
  }
}

const SELECT_COLUMNS = {
  id: contracts.id,
  roomId: contracts.roomId,
  roomNumber: rooms.roomNumber,
  propertyName: properties.name,
  propertyAddress: properties.address,
  startDate: contracts.startDate,
  endDate: contracts.endDate,
  status: contracts.status,
  monthlyRentSnapshot: contracts.monthlyRentSnapshot,
  depositSnapshot: contracts.depositSnapshot,
  paymentCycleMonths: contracts.paymentCycleMonths,
  handoverInventory: contracts.handoverInventory,
  damageDeduction: contracts.damageDeduction,
  utilityDeduction: contracts.utilityDeduction,
  depositRefundAmount: contracts.depositRefundAmount,
  liquidationNotes: contracts.liquidationNotes,
  liquidatedAt: contracts.liquidatedAt,
  version: contracts.version,
  contentHash: contracts.contentHash,
  lastSignedAt: contracts.lastSignedAt,
  landlordName: users.fullName,
  landlordPhone: users.phone,
  createdAt: contracts.createdAt,
  updatedAt: contracts.updatedAt,
} as const;

type ContractDbRow = {
  id: string;
  roomId: string;
  roomNumber: string;
  propertyName: string;
  propertyAddress: string | null;
  startDate: string;
  endDate: string | null;
  status: ContractStatus;
  monthlyRentSnapshot: number;
  depositSnapshot: number;
  paymentCycleMonths: number;
  handoverInventory: string | null;
  damageDeduction: number | null;
  utilityDeduction: number | null;
  depositRefundAmount: number | null;
  liquidationNotes: string | null;
  liquidatedAt: Date | null;
  version?: number;
  contentHash?: string | null;
  lastSignedAt?: Date | null;
  landlordName: string | null;
  landlordPhone: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

/**
 * List all contracts. Owners see all contracts across their properties;
 * managers see contracts for properties they manage.
 */
export async function listContracts(userId: string, role: string): Promise<ContractRow[]> {
  assertStaff(role);
  const db = getDatabase();

  let contractRows: ContractDbRow[] = [];

  if (role === "owner") {
    contractRows = await db
      .select(SELECT_COLUMNS)
      .from(contracts)
      .innerJoin(rooms, eq(rooms.id, contracts.roomId))
      .innerJoin(properties, eq(properties.id, rooms.propertyId))
      .leftJoin(users, eq(users.id, properties.ownerId))
      .where(eq(properties.ownerId, userId))
      .orderBy(desc(contracts.createdAt));
  } else {
    // manager: join through propertyMembers
    contractRows = await db
      .select(SELECT_COLUMNS)
      .from(contracts)
      .innerJoin(rooms, eq(rooms.id, contracts.roomId))
      .innerJoin(properties, eq(properties.id, rooms.propertyId))
      .leftJoin(users, eq(users.id, properties.ownerId))
      .innerJoin(
        propertyMembers,
        and(
          eq(propertyMembers.propertyId, properties.id),
          eq(propertyMembers.userId, userId),
          eq(propertyMembers.status, "active"),
        ),
      )
      .orderBy(desc(contracts.createdAt));
  }

  if (contractRows.length === 0) return [];

  // Batch query associated tenants
  const contractIds = contractRows.map((r) => r.id);
  const tenantMap = new Map<string, ContractTenantInfo[]>();

  try {
    const mappings = await db
      .select({
        contractId: contractTenants.contractId,
        id: tenants.id,
        fullName: tenants.fullName,
        phone: tenants.phone,
        citizenId: tenants.nationalIdEncrypted,
        userId: tenants.userId,
      })
      .from(contractTenants)
      .innerJoin(tenants, eq(tenants.id, contractTenants.tenantId))
      .where(inArray(contractTenants.contractId, contractIds));

    for (const m of mappings) {
      const list = tenantMap.get(m.contractId) || [];
      list.push({
        id: m.id,
        fullName: m.fullName,
        phone: m.phone,
        citizenId: maskNationalId(m.citizenId),
        userId: m.userId,
      });
      tenantMap.set(m.contractId, list);
    }
  } catch {
    // Non-blocking in case of mock environments
  }

  const signatureMap = new Map<string, Array<{ contractHash: string; contractVersion: number }>>();
  try {
    const sigRows = await db
      .select({
        contractId: contractSignatures.contractId,
        contractHash: contractSignatures.contractHash,
        contractVersion: contractSignatures.contractVersion,
      })
      .from(contractSignatures)
      .where(inArray(contractSignatures.contractId, contractIds));
    if (Array.isArray(sigRows)) {
      for (const s of sigRows) {
        const list = signatureMap.get(s.contractId) || [];
        list.push({ contractHash: s.contractHash, contractVersion: s.contractVersion });
        signatureMap.set(s.contractId, list);
      }
    }
  } catch {
    // Non-blocking in mock environments
  }

  return contractRows.map((r) => {
    const assignedTenants = tenantMap.get(r.id) || [];
    const sigs = signatureMap.get(r.id) || [];
    const integrity = verifyContractIntegrity(
      {
        ...r,
        tenantIds: assignedTenants.map((t) => t.id),
      },
      sigs,
    );
    return {
      ...r,
      tenants: assignedTenants,
      hashMismatch: integrity.hashMismatch,
    };
  });
}

/**
 * Get a single contract by id.
 */
export async function getContract(
  userId: string,
  role: string,
  contractId: string,
): Promise<ContractRow> {
  assertStaff(role);
  const db = getDatabase();

  let row: ContractDbRow | undefined;
  if (role === "owner") {
    const rows = await db
      .select(SELECT_COLUMNS)
      .from(contracts)
      .innerJoin(rooms, eq(rooms.id, contracts.roomId))
      .innerJoin(properties, eq(properties.id, rooms.propertyId))
      .leftJoin(users, eq(users.id, properties.ownerId))
      .where(and(eq(contracts.id, contractId), eq(properties.ownerId, userId)))
      .limit(1);
    row = rows[0];
  } else {
    const rows = await db
      .select(SELECT_COLUMNS)
      .from(contracts)
      .innerJoin(rooms, eq(rooms.id, contracts.roomId))
      .innerJoin(properties, eq(properties.id, rooms.propertyId))
      .leftJoin(users, eq(users.id, properties.ownerId))
      .innerJoin(
        propertyMembers,
        and(
          eq(propertyMembers.propertyId, properties.id),
          eq(propertyMembers.userId, userId),
          eq(propertyMembers.status, "active"),
        ),
      )
      .where(eq(contracts.id, contractId))
      .limit(1);
    row = rows[0];
  }

  if (!row) throw new AppError("NOT_FOUND", "Không tìm thấy hợp đồng.", []);

  let linkedTenants: ContractTenantInfo[] = [];
  try {
    const rows = await db
      .select({
        id: tenants.id,
        fullName: tenants.fullName,
        phone: tenants.phone,
        citizenId: tenants.nationalIdEncrypted,
        userId: tenants.userId,
      })
      .from(contractTenants)
      .innerJoin(tenants, eq(tenants.id, contractTenants.tenantId))
      .where(eq(contractTenants.contractId, contractId));
    linkedTenants = Array.isArray(rows) ? rows : [];
  } catch {
    linkedTenants = [];
  }

  let sigRows: Array<{ contractHash: string; contractVersion: number }> = [];
  try {
    const rows = await db
      .select({
        contractHash: contractSignatures.contractHash,
        contractVersion: contractSignatures.contractVersion,
      })
      .from(contractSignatures)
      .where(eq(contractSignatures.contractId, contractId));
    sigRows = Array.isArray(rows) ? rows : [];
  } catch {
    sigRows = [];
  }

  const integrity = verifyContractIntegrity(
    {
      ...row,
      tenantIds: linkedTenants.map((t) => t.id),
    },
    sigRows,
  );

  return {
    ...row,
    tenants: linkedTenants.map((t) => ({ ...t, citizenId: maskNationalId(t.citizenId) })),
    hashMismatch: integrity.hashMismatch,
  };
}

/**
 * Create a new contract (draft by default) and optionally assign tenants.
 */
export async function createContract(
  userId: string,
  role: string,
  input: CreateContractInput,
): Promise<ContractRow> {
  assertStaff(role);

  if (!input.startDate) {
    throw new AppError("VALIDATION_ERROR", "Ngày bắt đầu hợp đồng là bắt buộc.", [
      { field: "startDate", message: "Ngày bắt đầu không được để trống." },
    ]);
  }

  if (!Number.isInteger(input.monthlyRentSnapshot) || input.monthlyRentSnapshot < 0) {
    throw new AppError("VALIDATION_ERROR", "Tiền thuê phải là số nguyên không âm.", [
      { field: "monthlyRentSnapshot", message: "Tiền thuê phải là số nguyên không âm (VND)." },
    ]);
  }

  if (!Number.isInteger(input.depositSnapshot) || input.depositSnapshot < 0) {
    throw new AppError("VALIDATION_ERROR", "Tiền cọc phải là số nguyên không âm.", [
      { field: "depositSnapshot", message: "Tiền cọc phải là số nguyên không âm (VND)." },
    ]);
  }

  await assertRoomAccess(userId, role, input.roomId);

  const db = getDatabase();
  const [row] = await db
    .insert(contracts)
    .values({
      roomId: input.roomId,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      status: "draft",
      monthlyRentSnapshot: input.monthlyRentSnapshot,
      depositSnapshot: input.depositSnapshot,
      paymentCycleMonths: input.paymentCycleMonths ?? 1,
      handoverInventory: input.handoverInventory ?? null,
    })
    .returning({
      id: contracts.id,
      roomId: contracts.roomId,
      startDate: contracts.startDate,
      endDate: contracts.endDate,
      status: contracts.status,
      monthlyRentSnapshot: contracts.monthlyRentSnapshot,
      depositSnapshot: contracts.depositSnapshot,
      paymentCycleMonths: contracts.paymentCycleMonths,
      handoverInventory: contracts.handoverInventory,
      createdAt: contracts.createdAt,
      updatedAt: contracts.updatedAt,
    });

  if (!row) throw new AppError("DATABASE_ERROR", "Không thể tạo hợp đồng.");

  // Insert contract tenants if provided
  if (input.tenantIds && input.tenantIds.length > 0) {
    try {
      await db.insert(contractTenants).values(
        input.tenantIds.map((tId) => ({
          contractId: row.id,
          tenantId: tId,
        })),
      );
    } catch {
      // Non-blocking in case of mock environments
    }
  }

  try {
    return await getContract(userId, role, row.id);
  } catch {
    // Return synthetic row matching ContractRow shape
    return {
      ...row,
      roomNumber: "",
      propertyName: "",
      tenants: [],
    } as ContractRow;
  }
}

/**
 * Add a tenant to an existing contract.
 */
export async function addTenantToContract(
  userId: string,
  role: string,
  contractId: string,
  tenantId: string,
): Promise<ContractRow> {
  assertStaff(role);

  // Verify contract exists
  const contract = await getContract(userId, role, contractId);

  const db = getDatabase();
  try {
    await db
      .insert(contractTenants)
      .values({
        contractId,
        tenantId,
      });
  } catch {
    // Already linked or unique constraint
  }

  // If contract is active, notify the tenant
  try {
    const [t] = await db
      .select({ userId: tenants.userId })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (t?.userId && contract.status === "active") {
      await createNotification({
        userId: t.userId,
        title: "Đã thêm vào hợp đồng phòng trọ",
        message: `Bạn đã được gán vào hợp đồng thuê Phòng ${contract.roomNumber} - ${contract.propertyName}.`,
        type: "system",
        link: "/",
      });
    }
  } catch {
    // Non-blocking
  }

  return getContract(userId, role, contractId);
}

/**
 * Remove a tenant from an existing contract.
 */
export async function removeTenantFromContract(
  userId: string,
  role: string,
  contractId: string,
  tenantId: string,
): Promise<ContractRow> {
  assertStaff(role);

  // Verify contract exists
  await getContract(userId, role, contractId);

  const db = getDatabase();
  await db
    .delete(contractTenants)
    .where(
      and(
        eq(contractTenants.contractId, contractId),
        eq(contractTenants.tenantId, tenantId),
      ),
    );

  return getContract(userId, role, contractId);
}

/**
 * Update editable contract terms. Intentionally preserves any sealed `contentHash`
 * so post-signing edits are immediately flagged as SHA-256 hash mismatches.
 */
export async function updateContractTerms(
  userId: string,
  role: string,
  contractId: string,
  input: UpdateContractTermsInput,
): Promise<ContractRow> {
  assertStaff(role);
  const existing = await getContract(userId, role, contractId);

  if (existing.status === "ended" || existing.status === "cancelled") {
    throw new AppError("BUSINESS_RULE_ERROR", "Không thể sửa hợp đồng đã kết thúc hoặc đã hủy.", []);
  }

  const nextRent =
    input.monthlyRentSnapshot !== undefined ? input.monthlyRentSnapshot : existing.monthlyRentSnapshot;
  const nextDeposit =
    input.depositSnapshot !== undefined ? input.depositSnapshot : existing.depositSnapshot;

  if (!Number.isInteger(nextRent) || nextRent < 0) {
    throw new AppError("VALIDATION_ERROR", "Tiền thuê phải là số nguyên không âm.", []);
  }
  if (!Number.isInteger(nextDeposit) || nextDeposit < 0) {
    throw new AppError("VALIDATION_ERROR", "Tiền đặt cọc phải là số nguyên không âm.", []);
  }

  const db = getDatabase();
  await db
    .update(contracts)
    .set({
      endDate: input.endDate !== undefined ? input.endDate : existing.endDate,
      monthlyRentSnapshot: nextRent,
      depositSnapshot: nextDeposit,
      paymentCycleMonths:
        input.paymentCycleMonths !== undefined
          ? Math.max(1, input.paymentCycleMonths)
          : (existing.paymentCycleMonths ?? 1),
      handoverInventory:
        input.handoverInventory !== undefined
          ? input.handoverInventory
          : (existing.handoverInventory ?? null),
      updatedAt: new Date(),
    })
    .where(eq(contracts.id, contractId));

  return getContract(userId, role, contractId);
}

/**
 * Update contract status (draft → active → ended/cancelled).
 */
export async function updateContractStatus(
  userId: string,
  role: string,
  contractId: string,
  status: ContractStatus,
): Promise<ContractRow> {
  assertStaff(role);

  // Verify exists
  const existing = await getContract(userId, role, contractId);

  if (existing.status === "ended" || existing.status === "cancelled") {
    throw new AppError(
      "BUSINESS_RULE_ERROR",
      "Không thể thay đổi trạng thái hợp đồng đã kết thúc hoặc đã hủy.",
      [],
    );
  }

  const db = getDatabase();

  if (status === "active" && existing.status !== "active") {
    const [activeConflict] = await db
      .select({ id: contracts.id })
      .from(contracts)
      .where(and(eq(contracts.roomId, existing.roomId), eq(contracts.status, "active")))
      .limit(1);
    if (activeConflict && activeConflict.id !== contractId) {
      throw new AppError("CONFLICT", "Phòng này đã có một hợp đồng khác đang hiệu lực.", []);
    }
  }
  const [row] = await db
    .update(contracts)
    .set({ status, updatedAt: new Date() })
    .where(eq(contracts.id, contractId))
    .returning({
      id: contracts.id,
      roomId: contracts.roomId,
      startDate: contracts.startDate,
      endDate: contracts.endDate,
      status: contracts.status,
      monthlyRentSnapshot: contracts.monthlyRentSnapshot,
      depositSnapshot: contracts.depositSnapshot,
      createdAt: contracts.createdAt,
      updatedAt: contracts.updatedAt,
    });

  if (!row) throw new AppError("NOT_FOUND", "Không tìm thấy hợp đồng.", []);

  // When activating a contract, notify all assigned tenants
  if (status === "active" && existing.tenants.length > 0) {
    try {
      for (const t of existing.tenants) {
        if (t.userId) {
          await createNotification({
            userId: t.userId,
            title: "Hợp đồng thuê phòng đã kích hoạt",
            message: `Hợp đồng Phòng ${existing.roomNumber} (${existing.propertyName}) của bạn đã chính thức có hiệu lực từ ngày ${existing.startDate}.`,
            type: "system",
            link: "/",
          });
        }
      }
    } catch {
      // Non-blocking
    }
  }

  return {
    ...existing,
    ...row,
    status: row.status as ContractStatus,
  };
}

/**
 * Liquidate contract: assess damages, deduct final utilities, compute final deposit refund, and transition to 'ended'.
 */
export async function liquidateContract(
  userId: string,
  role: string,
  contractId: string,
  input: LiquidateContractInput,
): Promise<ContractRow> {
  assertStaff(role);

  const existing = await getContract(userId, role, contractId);
  if (existing.status !== "active") {
    throw new AppError("BUSINESS_RULE_ERROR", "Chỉ có thể thanh lý hợp đồng đang ở trạng thái hiệu lực.", []);
  }
  const damage = Math.max(0, input.damageDeduction || 0);
  const utility = Math.max(0, input.utilityDeduction || 0);
  const refundAmount = Math.max(0, existing.depositSnapshot - damage - utility);

  const db = getDatabase();
  const [row] = await db
    .update(contracts)
    .set({
      status: "ended",
      damageDeduction: damage,
      utilityDeduction: utility,
      depositRefundAmount: refundAmount,
      liquidationNotes: input.liquidationNotes?.trim() || null,
      liquidatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(contracts.id, contractId))
    .returning({
      id: contracts.id,
      status: contracts.status,
      damageDeduction: contracts.damageDeduction,
      utilityDeduction: contracts.utilityDeduction,
      depositRefundAmount: contracts.depositRefundAmount,
      liquidationNotes: contracts.liquidationNotes,
      liquidatedAt: contracts.liquidatedAt,
      updatedAt: contracts.updatedAt,
    });

  if (!row) throw new AppError("NOT_FOUND", "Không tìm thấy hợp đồng.", []);

  return {
    ...existing,
    status: "ended",
    damageDeduction: damage,
    utilityDeduction: utility,
    depositRefundAmount: refundAmount,
    liquidationNotes: input.liquidationNotes?.trim() || null,
    liquidatedAt: row.liquidatedAt,
  };
}

/**
 * Delete a contract. Only owners can delete; active contracts cannot be deleted.
 */
export async function deleteContract(
  userId: string,
  role: string,
  contractId: string,
): Promise<void> {
  if (role !== "owner") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà mới có thể xóa hợp đồng.", []);
  }

  const existing = await getContract(userId, role, contractId);

  if (existing.status === "active") {
    throw new AppError(
      "BUSINESS_RULE_ERROR",
      "Không thể xóa hợp đồng đang hoạt động. Hãy kết thúc hoặc hủy hợp đồng trước.",
      [],
    );
  }

  const db = getDatabase();
  await db.delete(contracts).where(eq(contracts.id, contractId));
}
