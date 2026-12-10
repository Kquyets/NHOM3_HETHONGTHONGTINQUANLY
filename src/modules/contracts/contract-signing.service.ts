import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getJwtSecret } from "../../config/env";
import { AppError } from "../../errors/app-error";
import { maskNationalId } from "../../lib/crypto/pii";
import { getDatabase } from "../../lib/database/client";
import {
  contracts,
  contractSignatures,
  contractSigningOtps,
  contractTenants,
  properties,
  propertyMembers,
  rooms,
  tenants,
  users,
} from "../../lib/database/schema";
import { createNotification } from "../notifications/notification.service";
import {
  computeContractContentHash,
  verifyContractIntegrity,
  type ContractIntegrityReport,
} from "./contract-hash";

export type SignerRole = "landlord" | "tenant";
export type OtpChannel = "email" | "sms";

export interface ContractSignatureDto {
  id: string;
  contractId: string;
  contractVersion: number;
  signerRole: SignerRole;
  signerName: string;
  signerContact: string;
  otpChannel: OtpChannel;
  signatureDataUrl: string;
  contractHash: string;
  otpVerified: boolean;
  ipAddress: string;
  userAgent: string | null;
  signedAt: string;
}

export interface ContractSigningSummary {
  contractId: string;
  contractVersion: number;
  signerRole: SignerRole;
  canSignCurrentRole: boolean;
  integrity: ContractIntegrityReport;
  signatures: ContractSignatureDto[];
  hasLandlordSigned: boolean;
  hasTenantSigned: boolean;
}

export interface ContractAccessContext {
  contract: {
    id: string;
    roomId: string;
    roomNumber: string;
    propertyId: string;
    propertyName: string;
    propertyAddress: string | null;
    ownerId: string;
    startDate: string;
    endDate: string | null;
    status: string;
    monthlyRentSnapshot: number;
    depositSnapshot: number;
    paymentCycleMonths: number;
    handoverInventory: string | null;
    version: number;
    contentHash: string | null;
    lastSignedAt: Date | null;
  };
  tenants: Array<{
    id: string;
    fullName: string;
    phone: string | null;
    citizenId: string | null;
    userId: string | null;
  }>;
  landlord: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  } | null;
  currentUser: {
    id: string;
    role: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
  signerRole: SignerRole;
}

function hashOtpCode(otpCode: string, contractId: string, userId: string): string {
  let secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    try {
      secret = getJwtSecret();
    } catch {
      secret = "hmanagers-otp-fallback-secret";
    }
  }
  return createHash("sha256")
    .update(`${secret}:${contractId}:${userId}:${otpCode}`)
    .digest("hex");
}

export function maskOtpDestination(channel: OtpChannel, destination: string): string {
  if (channel === "sms") {
    const digits = destination.replace(/\s+/g, "");
    if (digits.length <= 4) return "***";
    return `${"*".repeat(Math.max(3, digits.length - 3))}${digits.slice(-3)}`;
  }
  const [local, domain] = destination.split("@");
  if (!domain) return "***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export async function resolveContractSigningAccess(
  userId: string,
  role: string,
  contractId: string,
): Promise<ContractAccessContext> {
  const db = getDatabase();

  const [contractRow] = await db
    .select({
      id: contracts.id,
      roomId: contracts.roomId,
      roomNumber: rooms.roomNumber,
      propertyId: properties.id,
      propertyName: properties.name,
      propertyAddress: properties.address,
      ownerId: properties.ownerId,
      startDate: contracts.startDate,
      endDate: contracts.endDate,
      status: contracts.status,
      monthlyRentSnapshot: contracts.monthlyRentSnapshot,
      depositSnapshot: contracts.depositSnapshot,
      paymentCycleMonths: contracts.paymentCycleMonths,
      handoverInventory: contracts.handoverInventory,
      version: contracts.version,
      contentHash: contracts.contentHash,
      lastSignedAt: contracts.lastSignedAt,
    })
    .from(contracts)
    .innerJoin(rooms, eq(rooms.id, contracts.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (!contractRow) {
    throw new AppError("NOT_FOUND", "Không tìm thấy hợp đồng.", []);
  }

  const linkedTenants = await db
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

  const [currentUser] = await db
    .select({
      id: users.id,
      role: users.role,
      fullName: users.fullName,
      email: users.email,
      phone: users.phone,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!currentUser) {
    throw new AppError("UNAUTHORIZED", "Tài khoản không tồn tại.", []);
  }

  let signerRole: SignerRole;

  if (role === "owner") {
    if (contractRow.ownerId !== userId) {
      throw new AppError("FORBIDDEN", "Bạn không có quyền truy cập hợp đồng này.", []);
    }
    signerRole = "landlord";
  } else if (role === "manager") {
    const [member] = await db
      .select({ id: propertyMembers.id })
      .from(propertyMembers)
      .where(
        and(
          eq(propertyMembers.propertyId, contractRow.propertyId),
          eq(propertyMembers.userId, userId),
          eq(propertyMembers.status, "active"),
        ),
      )
      .limit(1);
    if (!member) {
      throw new AppError("FORBIDDEN", "Bạn không được phân quyền quản lý hợp đồng này.", []);
    }
    signerRole = "landlord";
  } else if (role === "tenant") {
    const isLinked = linkedTenants.some((t) => t.userId === userId);
    if (!isLinked) {
      throw new AppError("FORBIDDEN", "Hợp đồng này không thuộc tài khoản của bạn.", []);
    }
    signerRole = "tenant";
  } else {
    throw new AppError("FORBIDDEN", "Vai trò không hợp lệ để thao tác hợp đồng.", []);
  }

  const [landlordRow] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      phone: users.phone,
    })
    .from(users)
    .where(eq(users.id, contractRow.ownerId))
    .limit(1);

  return {
    contract: contractRow,
    tenants: linkedTenants.map((t) => ({
      ...t,
      citizenId: maskNationalId(t.citizenId),
    })),
    landlord: landlordRow
      ? {
          ...landlordRow,
          fullName: landlordRow.fullName || landlordRow.email,
        }
      : null,
    currentUser: {
      ...currentUser,
      fullName: currentUser.fullName || currentUser.email,
    },
    signerRole,
  };
}

export async function getContractSigningSummary(
  userId: string,
  role: string,
  contractId: string,
): Promise<ContractSigningSummary> {
  const ctx = await resolveContractSigningAccess(userId, role, contractId);
  const db = getDatabase();

  const sigRows = await db
    .select()
    .from(contractSignatures)
    .where(eq(contractSignatures.contractId, contractId))
    .orderBy(desc(contractSignatures.signedAt));

  const integrity = verifyContractIntegrity(
    {
      ...ctx.contract,
      tenantIds: ctx.tenants.map((t) => t.id),
    },
    sigRows.map((s) => ({
      contractHash: s.contractHash,
      contractVersion: s.contractVersion,
    })),
  );

  const mapped: ContractSignatureDto[] = sigRows.map((s) => ({
    id: s.id,
    contractId: s.contractId,
    contractVersion: s.contractVersion,
    signerRole: s.signerRole as SignerRole,
    signerName: s.signerName,
    signerContact: s.signerContact,
    otpChannel: s.otpChannel as OtpChannel,
    signatureDataUrl: s.signatureDataUrl,
    contractHash: s.contractHash,
    otpVerified: s.otpVerified,
    ipAddress: s.ipAddress,
    userAgent: s.userAgent,
    signedAt: s.signedAt.toISOString(),
  }));

  const currentVersionSigs = mapped.filter((s) => s.contractVersion === ctx.contract.version);
  return {
    contractId,
    contractVersion: ctx.contract.version,
    signerRole: ctx.signerRole,
    canSignCurrentRole:
      ctx.contract.status !== "cancelled" &&
      ctx.contract.status !== "ended" &&
      !integrity.hashMismatch &&
      !currentVersionSigs.some((s) => s.signerRole === ctx.signerRole),
    integrity,
    signatures: mapped,
    hasLandlordSigned: currentVersionSigs.some((s) => s.signerRole === "landlord"),
    hasTenantSigned: currentVersionSigs.some((s) => s.signerRole === "tenant"),
  };
}

export async function requestContractSigningOtp(
  userId: string,
  role: string,
  contractId: string,
  channel: OtpChannel,
  ipAddress: string,
): Promise<{
  channel: OtpChannel;
  maskedDestination: string;
  expiresAt: string;
  devOtpPreview?: string;
}> {
  const ctx = await resolveContractSigningAccess(userId, role, contractId);

  if (ctx.contract.status === "cancelled" || ctx.contract.status === "ended") {
    throw new AppError("BUSINESS_RULE_ERROR", "Không thể ký hợp đồng đã kết thúc hoặc đã hủy.", []);
  }

  let destination = ctx.currentUser.email;
  if (channel === "sms") {
    const linkedPhone =
      ctx.signerRole === "tenant"
        ? (ctx.tenants.find((t) => t.userId === userId)?.phone ?? ctx.currentUser.phone)
        : ctx.currentUser.phone;
    if (!linkedPhone) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Tài khoản chưa có số điện thoại để nhận OTP SMS. Vui lòng chọn xác thực qua Email.",
        [],
      );
    }
    destination = linkedPhone;
  }

  const otpCode = String(randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const otpHash = hashOtpCode(otpCode, contractId, userId);

  const db = getDatabase();
  await db.insert(contractSigningOtps).values({
    contractId,
    userId,
    signerRole: ctx.signerRole,
    channel,
    destination,
    otpHash,
    expiresAt,
    ipAddress,
  });

  try {
    await createNotification({
      userId,
      title: `Mã OTP ký hợp đồng Phòng ${ctx.contract.roomNumber}`,
      message: `Mã xác thực ký hợp đồng điện tử của bạn là ${otpCode} (hiệu lực 10 phút). Tuyệt đối không chia sẻ mã này.`,
      type: "system",
      link: ctx.signerRole === "tenant" ? "/" : "/contracts",
    });
  } catch {
    // Non-blocking notification failure
  }

  const hasExternalTransport = Boolean(process.env.SMTP_HOST || process.env.SMS_WEBHOOK_URL);
  return {
    channel,
    maskedDestination: maskOtpDestination(channel, destination),
    expiresAt: expiresAt.toISOString(),
    ...(!hasExternalTransport ? { devOtpPreview: otpCode } : {}),
  };
}

export async function signContractWithOtp(input: {
  userId: string;
  role: string;
  contractId: string;
  otpCode: string;
  signatureDataUrl: string;
  ipAddress: string;
  userAgent: string | null;
}): Promise<ContractSigningSummary> {
  const { userId, role, contractId, otpCode, signatureDataUrl, ipAddress, userAgent } = input;
  const ctx = await resolveContractSigningAccess(userId, role, contractId);

  if (ctx.contract.status === "cancelled" || ctx.contract.status === "ended") {
    throw new AppError("BUSINESS_RULE_ERROR", "Không thể ký hợp đồng đã kết thúc hoặc đã hủy.", []);
  }

  if (!signatureDataUrl || !signatureDataUrl.startsWith("data:image/png;base64,")) {
    throw new AppError("VALIDATION_ERROR", "Chữ ký điện tử phải là ảnh PNG hợp lệ.", []);
  }
  if (signatureDataUrl.length > 600_000) {
    throw new AppError("VALIDATION_ERROR", "Kích thước ảnh chữ ký vượt quá giới hạn 450KB.", []);
  }

  const trimmedOtp = otpCode.trim();
  if (!/^\d{6}$/.test(trimmedOtp)) {
    throw new AppError("VALIDATION_ERROR", "Mã OTP phải gồm đúng 6 chữ số.", []);
  }

  const db = getDatabase();
  const [latestOtp] = await db
    .select()
    .from(contractSigningOtps)
    .where(
      and(
        eq(contractSigningOtps.contractId, contractId),
        eq(contractSigningOtps.userId, userId),
        eq(contractSigningOtps.signerRole, ctx.signerRole),
        isNull(contractSigningOtps.consumedAt),
      ),
    )
    .orderBy(desc(contractSigningOtps.createdAt))
    .limit(1);

  if (!latestOtp) {
    throw new AppError("VALIDATION_ERROR", "Vui lòng yêu cầu gửi mã OTP trước khi ký hợp đồng.", []);
  }
  if (latestOtp.expiresAt.getTime() < Date.now()) {
    throw new AppError("VALIDATION_ERROR", "Mã OTP đã hết hạn. Vui lòng gửi lại mã mới.", []);
  }
  if (latestOtp.attempts >= 5) {
    throw new AppError("RATE_LIMITED", "Nhập sai OTP quá 5 lần. Vui lòng yêu cầu mã OTP mới.", []);
  }

  const candidateHash = hashOtpCode(trimmedOtp, contractId, userId);
  if (candidateHash !== latestOtp.otpHash) {
    await db
      .update(contractSigningOtps)
      .set({ attempts: latestOtp.attempts + 1 })
      .where(eq(contractSigningOtps.id, latestOtp.id));
    throw new AppError("VALIDATION_ERROR", "Mã OTP không chính xác. Vui lòng kiểm tra lại.", []);
  }

  // Check contract integrity before signing
  const currentHash = computeContractContentHash({
    ...ctx.contract,
    tenantIds: ctx.tenants.map((t) => t.id),
  });
  if (ctx.contract.contentHash && ctx.contract.contentHash !== currentHash) {
    throw new AppError(
      "CONFLICT",
      "Nội dung hợp đồng đã bị sửa đổi sau lần ký trước (mã băm SHA-256 sai lệch). Vui lòng tạo phiên bản ký mới.",
      [],
    );
  }

  const now = new Date();
  await db
    .update(contractSigningOtps)
    .set({ consumedAt: now })
    .where(eq(contractSigningOtps.id, latestOtp.id));

  await db
    .insert(contractSignatures)
    .values({
      contractId,
      contractVersion: ctx.contract.version,
      signerRole: ctx.signerRole,
      signerUserId: userId,
      signerName: ctx.currentUser.fullName,
      signerContact: latestOtp.destination,
      otpChannel: latestOtp.channel,
      signatureDataUrl,
      contractHash: currentHash,
      otpVerified: true,
      ipAddress,
      userAgent,
      signedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        contractSignatures.contractId,
        contractSignatures.signerRole,
        contractSignatures.contractVersion,
      ],
      set: {
        signerName: ctx.currentUser.fullName,
        signerContact: latestOtp.destination,
        otpChannel: latestOtp.channel,
        signatureDataUrl,
        contractHash: currentHash,
        otpVerified: true,
        ipAddress,
        userAgent,
        signedAt: now,
      },
    });

  await db
    .update(contracts)
    .set({
      contentHash: currentHash,
      lastSignedAt: now,
      updatedAt: now,
    })
    .where(eq(contracts.id, contractId));

  // Notify counterparty
  try {
    if (ctx.signerRole === "landlord") {
      for (const t of ctx.tenants) {
        if (t.userId) {
          await createNotification({
            userId: t.userId,
            title: `Chủ nhà đã ký điện tử HĐ Phòng ${ctx.contract.roomNumber}`,
            message: `Chủ nhà ${ctx.currentUser.fullName} đã ký hợp đồng Phòng ${ctx.contract.roomNumber}. Vui lòng kiểm tra và ký xác nhận phía khách thuê.`,
            type: "system",
            link: "/",
          });
        }
      }
    } else if (ctx.landlord?.id) {
      await createNotification({
        userId: ctx.landlord.id,
        title: `Khách thuê đã ký điện tử HĐ Phòng ${ctx.contract.roomNumber}`,
        message: `${ctx.currentUser.fullName} đã hoàn tất ký điện tử (OTP) cho Phòng ${ctx.contract.roomNumber}.`,
        type: "system",
        link: "/contracts",
      });
    }
  } catch {
    // Non-blocking notification failure
  }

  return getContractSigningSummary(userId, role, contractId);
}

export async function bumpContractVersionForResign(
  userId: string,
  role: string,
  contractId: string,
): Promise<ContractSigningSummary> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới được phát hành phiên bản ký lại.", []);
  }
  const ctx = await resolveContractSigningAccess(userId, role, contractId);
  const db = getDatabase();

  await db
    .update(contracts)
    .set({
      version: ctx.contract.version + 1,
      contentHash: null,
      updatedAt: new Date(),
    })
    .where(eq(contracts.id, contractId));

  return getContractSigningSummary(userId, role, contractId);
}
