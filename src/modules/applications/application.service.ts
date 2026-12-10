import { and, desc, eq } from "drizzle-orm";
import { AppError } from "../../errors/app-error";
import { encryptPii, maskNationalId } from "../../lib/crypto/pii";
import { getDatabase } from "../../lib/database/client";
import {
  contracts,
  contractTenants,
  properties,
  propertyMembers,
  rentalApplications,
  rooms,
  tenants,
} from "../../lib/database/schema";
import { createNotification } from "../notifications/notification.service";

export type ApplicationStatus = "pending" | "approved" | "rejected" | "converted";

export interface RentalApplicationDto {
  id: string;
  roomId: string;
  propertyId: string;
  roomNumber?: string;
  propertyName?: string;
  monthlyRent?: number;
  userId: string | null;
  fullName: string;
  phone: string;
  email: string | null;
  maskedNationalId: string | null;
  birthDate: string | null;
  permanentAddress: string | null;
  desiredMoveInDate: string;
  desiredEndDate: string | null;
  occupantsCount: number;
  notes: string | null;
  qrScanned: boolean;
  status: ApplicationStatus;
  rejectionReason: string | null;
  convertedContractId: string | null;
  createdAt: string;
}

export interface SubmitApplicationInput {
  roomId: string;
  userId?: string | null;
  fullName: string;
  phone: string;
  email?: string | null;
  nationalId?: string | null;
  birthDate?: string | null;
  permanentAddress?: string | null;
  desiredMoveInDate: string;
  desiredEndDate?: string | null;
  occupantsCount?: number;
  notes?: string | null;
  qrScanned?: boolean;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertStaff(role: string): void {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà và quản lý mới có quyền duyệt đơn.", []);
  }
}

export async function submitRentalApplication(
  input: SubmitApplicationInput,
): Promise<RentalApplicationDto> {
  const fullName = input.fullName?.trim();
  const phone = input.phone?.trim();
  if (!fullName || fullName.length < 2) {
    throw new AppError("VALIDATION_ERROR", "Vui lòng nhập họ và tên người đăng ký.", []);
  }
  if (!phone || phone.replace(/[^0-9+]/g, "").length < 9) {
    throw new AppError("VALIDATION_ERROR", "Số điện thoại không hợp lệ.", []);
  }
  if (!input.desiredMoveInDate) {
    throw new AppError("VALIDATION_ERROR", "Vui lòng chọn ngày dự kiến dọn vào.", []);
  }
  if (!UUID_REGEX.test(input.roomId)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Phòng mẫu minh họa chưa liên kết bất động sản thật — vui lòng đăng ký trên phòng thật của chủ nhà.",
      [],
    );
  }

  const db = getDatabase();
  const [roomInfo] = await db
    .select({
      roomId: rooms.id,
      roomNumber: rooms.roomNumber,
      monthlyRent: rooms.monthlyRent,
      propertyId: properties.id,
      propertyName: properties.name,
      ownerId: properties.ownerId,
    })
    .from(rooms)
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(and(eq(rooms.id, input.roomId), eq(rooms.isArchived, false)))
    .limit(1);

  if (!roomInfo) {
    throw new AppError("NOT_FOUND", "Không tìm thấy phòng trọ để gửi đơn đăng ký.", []);
  }

  const nationalIdEncrypted = encryptPii(input.nationalId);

  const [created] = await db
    .insert(rentalApplications)
    .values({
      roomId: roomInfo.roomId,
      propertyId: roomInfo.propertyId,
      userId: input.userId ?? null,
      fullName,
      phone,
      email: input.email?.trim() || null,
      nationalIdEncrypted,
      birthDate: input.birthDate || null,
      permanentAddress: input.permanentAddress?.trim() || null,
      desiredMoveInDate: input.desiredMoveInDate,
      desiredEndDate: input.desiredEndDate || null,
      occupantsCount: Math.max(1, Number(input.occupantsCount || 1)),
      notes: input.notes?.trim() || null,
      qrScanned: Boolean(input.qrScanned),
      status: "pending",
    })
    .returning();

  try {
    await createNotification({
      userId: roomInfo.ownerId,
      title: `Đơn đăng ký thuê Phòng ${roomInfo.roomNumber}`,
      message: `${fullName} (${phone}) vừa gửi đơn đăng ký thuê Phòng ${roomInfo.roomNumber} — ${roomInfo.propertyName}.`,
      type: "system",
      link: "/contracts",
    });
  } catch {
    // Non-blocking notification failure
  }

  return {
    id: created.id,
    roomId: created.roomId,
    propertyId: created.propertyId,
    roomNumber: roomInfo.roomNumber,
    propertyName: roomInfo.propertyName,
    monthlyRent: roomInfo.monthlyRent,
    userId: created.userId,
    fullName: created.fullName,
    phone: created.phone,
    email: created.email,
    maskedNationalId: maskNationalId(created.nationalIdEncrypted),
    birthDate: created.birthDate,
    permanentAddress: created.permanentAddress,
    desiredMoveInDate: created.desiredMoveInDate,
    desiredEndDate: created.desiredEndDate,
    occupantsCount: created.occupantsCount,
    notes: created.notes,
    qrScanned: created.qrScanned,
    status: created.status as ApplicationStatus,
    rejectionReason: created.rejectionReason,
    convertedContractId: created.convertedContractId,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listRentalApplications(
  userId: string,
  role: string,
): Promise<RentalApplicationDto[]> {
  const db = getDatabase();

  const selectCols = {
    id: rentalApplications.id,
    roomId: rentalApplications.roomId,
    propertyId: rentalApplications.propertyId,
    roomNumber: rooms.roomNumber,
    propertyName: properties.name,
    monthlyRent: rooms.monthlyRent,
    userId: rentalApplications.userId,
    fullName: rentalApplications.fullName,
    phone: rentalApplications.phone,
    email: rentalApplications.email,
    nationalIdEncrypted: rentalApplications.nationalIdEncrypted,
    birthDate: rentalApplications.birthDate,
    permanentAddress: rentalApplications.permanentAddress,
    desiredMoveInDate: rentalApplications.desiredMoveInDate,
    desiredEndDate: rentalApplications.desiredEndDate,
    occupantsCount: rentalApplications.occupantsCount,
    notes: rentalApplications.notes,
    qrScanned: rentalApplications.qrScanned,
    status: rentalApplications.status,
    rejectionReason: rentalApplications.rejectionReason,
    convertedContractId: rentalApplications.convertedContractId,
    createdAt: rentalApplications.createdAt,
  };

  let rows;
  if (role === "owner") {
    rows = await db
      .select(selectCols)
      .from(rentalApplications)
      .innerJoin(rooms, eq(rooms.id, rentalApplications.roomId))
      .innerJoin(properties, eq(properties.id, rentalApplications.propertyId))
      .where(eq(properties.ownerId, userId))
      .orderBy(desc(rentalApplications.createdAt));
  } else if (role === "manager") {
    rows = await db
      .select(selectCols)
      .from(rentalApplications)
      .innerJoin(rooms, eq(rooms.id, rentalApplications.roomId))
      .innerJoin(properties, eq(properties.id, rentalApplications.propertyId))
      .innerJoin(
        propertyMembers,
        and(
          eq(propertyMembers.propertyId, properties.id),
          eq(propertyMembers.userId, userId),
          eq(propertyMembers.status, "active"),
        ),
      )
      .orderBy(desc(rentalApplications.createdAt));
  } else {
    rows = await db
      .select(selectCols)
      .from(rentalApplications)
      .innerJoin(rooms, eq(rooms.id, rentalApplications.roomId))
      .innerJoin(properties, eq(properties.id, rentalApplications.propertyId))
      .where(eq(rentalApplications.userId, userId))
      .orderBy(desc(rentalApplications.createdAt));
  }

  return rows.map((r) => ({
    id: r.id,
    roomId: r.roomId,
    propertyId: r.propertyId,
    roomNumber: r.roomNumber,
    propertyName: r.propertyName,
    monthlyRent: r.monthlyRent,
    userId: r.userId,
    fullName: r.fullName,
    phone: r.phone,
    email: r.email,
    maskedNationalId: maskNationalId(r.nationalIdEncrypted),
    birthDate: r.birthDate,
    permanentAddress: r.permanentAddress,
    desiredMoveInDate: r.desiredMoveInDate,
    desiredEndDate: r.desiredEndDate,
    occupantsCount: r.occupantsCount,
    notes: r.notes,
    qrScanned: r.qrScanned,
    status: r.status as ApplicationStatus,
    rejectionReason: r.rejectionReason,
    convertedContractId: r.convertedContractId,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function reviewRentalApplication(
  userId: string,
  role: string,
  applicationId: string,
  decision: "approved" | "rejected",
  rejectionReason?: string | null,
): Promise<RentalApplicationDto> {
  assertStaff(role);
  const existingList = await listRentalApplications(userId, role);
  const target = existingList.find((a) => a.id === applicationId);
  if (!target) {
    throw new AppError("NOT_FOUND", "Không tìm thấy đơn đăng ký hoặc bạn không có quyền.", []);
  }
  if (target.status === "converted") {
    throw new AppError("BUSINESS_RULE_ERROR", "Đơn đăng ký đã được chuyển thành hợp đồng.", []);
  }

  const db = getDatabase();
  const now = new Date();
  await db
    .update(rentalApplications)
    .set({
      status: decision,
      reviewedByUserId: userId,
      reviewedAt: now,
      rejectionReason: decision === "rejected" ? (rejectionReason?.trim() || null) : null,
      updatedAt: now,
    })
    .where(eq(rentalApplications.id, applicationId));

  if (target.userId) {
    try {
      await createNotification({
        userId: target.userId,
        title:
          decision === "approved"
            ? `Đơn đăng ký Phòng ${target.roomNumber} đã được duyệt`
            : `Đơn đăng ký Phòng ${target.roomNumber} bị từ chối`,
        message:
          decision === "approved"
            ? `Chủ nhà đã duyệt đơn đăng ký thuê Phòng ${target.roomNumber} (${target.propertyName}).`
            : `Lý do: ${rejectionReason?.trim() || "Không đạt điều kiện thuê phòng."}`,
        type: "system",
        link: "/",
      });
    } catch {
      // ignore
    }
  }

  return {
    ...target,
    status: decision,
    rejectionReason: decision === "rejected" ? (rejectionReason?.trim() || null) : null,
  };
}

/**
 * Convert an approved application directly into a rental contract + linked tenant record
 * WITHOUT requiring the landlord to re-enter any tenant or room information.
 */
export async function convertApplicationToContract(
  userId: string,
  role: string,
  applicationId: string,
): Promise<{
  contractId: string;
  tenantId: string;
  application: RentalApplicationDto;
}> {
  assertStaff(role);
  const allowedList = await listRentalApplications(userId, role);
  const targetMeta = allowedList.find((a) => a.id === applicationId);
  if (!targetMeta) {
    throw new AppError("NOT_FOUND", "Không tìm thấy đơn đăng ký hoặc bạn không có quyền.", []);
  }
  if (targetMeta.status !== "approved") {
    throw new AppError(
      "BUSINESS_RULE_ERROR",
      "Chỉ có thể tạo hợp đồng từ đơn đã được duyệt (status = approved).",
      [],
    );
  }

  const db = getDatabase();
  const [appRow] = await db
    .select()
    .from(rentalApplications)
    .where(eq(rentalApplications.id, applicationId))
    .limit(1);

  if (!appRow) {
    throw new AppError("NOT_FOUND", "Không tìm thấy đơn đăng ký.", []);
  }

  const [roomRow] = await db
    .select({ id: rooms.id, monthlyRent: rooms.monthlyRent, roomNumber: rooms.roomNumber })
    .from(rooms)
    .where(eq(rooms.id, appRow.roomId))
    .limit(1);

  if (!roomRow) {
    throw new AppError("NOT_FOUND", "Phòng trong đơn đăng ký không còn tồn tại.", []);
  }

  // Reuse or create tenant profile automatically from application fields (including encrypted CCCD)
  let tenantId: string | null = null;
  if (appRow.userId) {
    const [existingByUser] = await db
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.userId, appRow.userId))
      .limit(1);
    if (existingByUser) {
      tenantId = existingByUser.id;
      await db
        .update(tenants)
        .set({
          fullName: appRow.fullName,
          phone: appRow.phone,
          birthDate: appRow.birthDate,
          hometown: appRow.permanentAddress,
          ...(appRow.nationalIdEncrypted
            ? { nationalIdEncrypted: appRow.nationalIdEncrypted }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(tenants.id, tenantId));
    }
  }

  if (!tenantId) {
    const [createdTenant] = await db
      .insert(tenants)
      .values({
        userId: appRow.userId,
        createdByUserId: userId,
        fullName: appRow.fullName,
        phone: appRow.phone,
        birthDate: appRow.birthDate,
        hometown: appRow.permanentAddress,
        nationalIdEncrypted: appRow.nationalIdEncrypted,
      })
      .returning({ id: tenants.id });
    tenantId = createdTenant.id;
  }

  const [createdContract] = await db
    .insert(contracts)
    .values({
      roomId: roomRow.id,
      startDate: appRow.desiredMoveInDate,
      endDate: appRow.desiredEndDate,
      status: "draft",
      monthlyRentSnapshot: roomRow.monthlyRent,
      depositSnapshot: roomRow.monthlyRent,
      paymentCycleMonths: 1,
      handoverInventory: `Tạo tự động từ đơn đăng ký #${appRow.id.slice(0, 8)} (${appRow.occupantsCount} người ở).`,
    })
    .returning({ id: contracts.id });

  await db.insert(contractTenants).values({
    contractId: createdContract.id,
    tenantId,
  });

  await db
    .update(rentalApplications)
    .set({
      status: "converted",
      convertedContractId: createdContract.id,
      updatedAt: new Date(),
    })
    .where(eq(rentalApplications.id, applicationId));

  return {
    contractId: createdContract.id,
    tenantId,
    application: {
      ...targetMeta,
      status: "converted",
      convertedContractId: createdContract.id,
    },
  };
}
