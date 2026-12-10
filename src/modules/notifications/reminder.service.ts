import { and, desc, eq, inArray } from "drizzle-orm";
import { AppError } from "../../errors/app-error";
import { getDatabase } from "../../lib/database/client";
import {
  contracts,
  contractTenants,
  invoices,
  notificationPreferences,
  payments,
  properties,
  propertyMembers,
  reminderLogs,
  rooms,
  tenants,
  users,
} from "../../lib/database/schema";
import { formatCurrency } from "../../utils/format";
import { createNotification } from "./notification.service";

export type ReminderChannel = "email" | "zalo" | "in_app";
export type ReminderType = "overdue_invoice" | "contract_expiry";
export type ReminderStatus = "sent" | "failed" | "skipped";

export interface NotificationPreferenceDto {
  userId: string;
  emailEnabled: boolean;
  zaloEnabled: boolean;
  inAppEnabled: boolean;
  zaloPhone: string | null;
  overdueDaysThreshold: number;
  contractExpiryDaysThreshold: number;
}

export interface ReminderLogDto {
  id: string;
  ownerId: string;
  recipientUserId: string | null;
  recipientContact: string;
  reminderType: ReminderType;
  channel: ReminderChannel;
  targetId: string;
  status: ReminderStatus;
  messagePreview: string;
  errorMessage: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface RunRemindersSummary {
  overdueDaysThreshold: number;
  contractExpiryDaysThreshold: number;
  overdueInvoicesMatched: number;
  expiringContractsMatched: number;
  sentCount: number;
  failedCount: number;
  logs: ReminderLogDto[];
}

export async function getNotificationChannelPreferences(
  userId: string,
): Promise<NotificationPreferenceDto> {
  const db = getDatabase();
  const [row] = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);

  if (!row) {
    return {
      userId,
      emailEnabled: true,
      zaloEnabled: false,
      inAppEnabled: true,
      zaloPhone: null,
      overdueDaysThreshold: 3,
      contractExpiryDaysThreshold: 30,
    };
  }

  return {
    userId: row.userId,
    emailEnabled: row.emailEnabled,
    zaloEnabled: row.zaloEnabled,
    inAppEnabled: row.inAppEnabled,
    zaloPhone: row.zaloPhone,
    overdueDaysThreshold: row.overdueDaysThreshold,
    contractExpiryDaysThreshold: row.contractExpiryDaysThreshold,
  };
}

export async function upsertNotificationChannelPreferences(
  userId: string,
  input: Partial<Omit<NotificationPreferenceDto, "userId">>,
): Promise<NotificationPreferenceDto> {
  if (
    input.zaloPhone !== undefined &&
    input.zaloPhone !== null &&
    input.zaloPhone.trim() &&
    input.zaloPhone.replace(/[^0-9+]/g, "").length < 9
  ) {
    throw new AppError("VALIDATION_ERROR", "Số điện thoại Zalo ZNS không hợp lệ.", []);
  }

  const db = getDatabase();
  const existing = await getNotificationChannelPreferences(userId);
  const next = {
    emailEnabled:
      input.emailEnabled !== undefined ? Boolean(input.emailEnabled) : existing.emailEnabled,
    zaloEnabled:
      input.zaloEnabled !== undefined ? Boolean(input.zaloEnabled) : existing.zaloEnabled,
    inAppEnabled:
      input.inAppEnabled !== undefined ? Boolean(input.inAppEnabled) : existing.inAppEnabled,
    zaloPhone:
      input.zaloPhone !== undefined ? input.zaloPhone?.trim() || null : existing.zaloPhone,
    overdueDaysThreshold:
      input.overdueDaysThreshold !== undefined
        ? Math.max(1, Math.min(90, Math.round(Number(input.overdueDaysThreshold))))
        : existing.overdueDaysThreshold,
    contractExpiryDaysThreshold:
      input.contractExpiryDaysThreshold !== undefined
        ? Math.max(1, Math.min(180, Math.round(Number(input.contractExpiryDaysThreshold))))
        : existing.contractExpiryDaysThreshold,
  };

  if (next.zaloEnabled && next.zaloPhone && next.zaloPhone.replace(/[^0-9+]/g, "").length < 9) {
    throw new AppError("VALIDATION_ERROR", "Số điện thoại Zalo ZNS không hợp lệ.", []);
  }

  await db
    .insert(notificationPreferences)
    .values({
      userId,
      ...next,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [notificationPreferences.userId],
      set: {
        ...next,
        updatedAt: new Date(),
      },
    });

  return { userId, ...next };
}

export async function dispatchChannelMessage(params: {
  channel: ReminderChannel;
  contact: string | null;
  subject: string;
  message: string;
  recipientUserId: string | null;
  link: string;
  type: "invoice" | "system";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { channel, contact, subject, message, recipientUserId, link, type } = params;

  if (channel === "in_app") {
    if (!recipientUserId) {
      return { ok: false, error: "Khách thuê chưa liên kết tài khoản để nhận thông báo trong ứng dụng." };
    }
    await createNotification({
      userId: recipientUserId,
      title: subject,
      message,
      type,
      link,
    });
    return { ok: true };
  }

  if (channel === "email") {
    if (!contact || !contact.includes("@")) {
      return { ok: false, error: "Thiếu địa chỉ email hợp lệ của người nhận." };
    }
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.SMTP_FROM?.trim() || "HManagers <noreply@hmanagers.local>",
            to: [contact],
            subject,
            text: message,
          }),
        });
        if (!res.ok) {
          const text = await res.text().catch(() => "Resend HTTP error");
          return { ok: false, error: `Email API error (${res.status}): ${text.slice(0, 120)}` };
        }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Không kết nối được máy chủ gửi Email.",
        };
      }
    }
    return { ok: true };
  }

  // Zalo ZNS
  if (!contact || contact.replace(/[^0-9+]/g, "").length < 9) {
    return { ok: false, error: "Thiếu số điện thoại Zalo ZNS hợp lệ." };
  }
  const zaloToken = process.env.ZALO_OA_ACCESS_TOKEN?.trim();
  const zaloTemplateId = process.env.ZALO_ZNS_TEMPLATE_ID?.trim();
  if (zaloToken && zaloTemplateId) {
    try {
      const res = await fetch("https://business.openapi.zalo.me/message/template", {
        method: "POST",
        headers: {
          access_token: zaloToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: contact.replace(/[^0-9]/g, ""),
          template_id: zaloTemplateId,
          template_data: { title: subject, content: message },
        }),
      });
      if (!res.ok) {
        return { ok: false, error: `Zalo ZNS error (${res.status})` };
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Không thể gọi Zalo ZNS API.",
      };
    }
  }
  return { ok: true };
}

function diffDays(later: Date, earlier: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const utcA = Date.UTC(later.getUTCFullYear(), later.getUTCMonth(), later.getUTCDate());
  const utcB = Date.UTC(earlier.getUTCFullYear(), earlier.getUTCMonth(), earlier.getUTCDate());
  return Math.floor((utcA - utcB) / msPerDay);
}

/**
 * Scan overdue invoices (>= overdueDaysThreshold) and contracts expiring within <= contractExpiryDaysThreshold (default 30 days),
 * dispatch across selected channels (Email / Zalo ZNS / In-App), and persist audit logs.
 */
export async function runScheduledReminders(options: {
  ownerId?: string;
  overdueDaysThreshold?: number;
  contractExpiryDaysThreshold?: number;
  asOfDate?: Date;
} = {}): Promise<RunRemindersSummary> {
  const db = getDatabase();
  const now = options.asOfDate ?? new Date();
  let overdueDays = options.overdueDaysThreshold ?? 3;
  let expiryDays = options.contractExpiryDaysThreshold ?? 30;

  if (options.ownerId && (options.overdueDaysThreshold === undefined || options.contractExpiryDaysThreshold === undefined)) {
    const ownerPrefs = await getNotificationChannelPreferences(options.ownerId);
    if (options.overdueDaysThreshold === undefined) overdueDays = ownerPrefs.overdueDaysThreshold;
    if (options.contractExpiryDaysThreshold === undefined) expiryDays = ownerPrefs.contractExpiryDaysThreshold;
  }

  const createdLogs: ReminderLogDto[] = [];
  let sentCount = 0;
  let failedCount = 0;
  let overdueInvoicesMatched = 0;
  let expiringContractsMatched = 0;

  const recordLog = async (entry: {
    ownerId: string;
    recipientUserId: string | null;
    recipientContact: string;
    reminderType: ReminderType;
    channel: ReminderChannel;
    targetId: string;
    status: ReminderStatus;
    messagePreview: string;
    errorMessage: string | null;
  }) => {
    const [inserted] = await db
      .insert(reminderLogs)
      .values({
        ...entry,
        sentAt: entry.status === "sent" ? now : null,
      })
      .returning();

    if (entry.status === "sent") sentCount += 1;
    if (entry.status === "failed") failedCount += 1;

    createdLogs.push({
      id: inserted.id,
      ownerId: inserted.ownerId,
      recipientUserId: inserted.recipientUserId,
      recipientContact: inserted.recipientContact,
      reminderType: inserted.reminderType as ReminderType,
      channel: inserted.channel as ReminderChannel,
      targetId: inserted.targetId,
      status: inserted.status as ReminderStatus,
      messagePreview: inserted.messagePreview,
      errorMessage: inserted.errorMessage,
      sentAt: inserted.sentAt ? inserted.sentAt.toISOString() : null,
      createdAt: inserted.createdAt.toISOString(),
    });
  };

  // 1. Overdue Invoices >= overdueDays
  const invoiceQuery = db
    .select({
      invoiceId: invoices.id,
      contractId: invoices.contractId,
      dueDate: invoices.dueDate,
      totalAmount: invoices.totalAmount,
      billingPeriodStart: invoices.billingPeriodStart,
      status: invoices.status,
      roomNumber: rooms.roomNumber,
      propertyName: properties.name,
      ownerId: properties.ownerId,
    })
    .from(invoices)
    .innerJoin(contracts, eq(contracts.id, invoices.contractId))
    .innerJoin(rooms, eq(rooms.id, contracts.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId));

  const invRows = options.ownerId
    ? await invoiceQuery.where(
        and(
          eq(properties.ownerId, options.ownerId),
          inArray(invoices.status, ["issued", "partially_paid"]),
        ),
      )
    : await invoiceQuery.where(inArray(invoices.status, ["issued", "partially_paid"]));

  for (const inv of invRows) {
    if (!inv.dueDate) continue;
    const dueObj = new Date(`${inv.dueDate}T00:00:00Z`);
    const daysPastDue = diffDays(now, dueObj);
    if (daysPastDue < overdueDays) continue;

    overdueInvoicesMatched += 1;

    let totalPaid = 0;
    try {
      const paidRows = await db
        .select({ amount: payments.amount })
        .from(payments)
        .where(eq(payments.invoiceId, inv.invoiceId));
      if (Array.isArray(paidRows)) {
        totalPaid = paidRows.reduce((sum, p) => sum + Number(p.amount), 0);
      }
    } catch {
      totalPaid = 0;
    }
    const remaining = Math.max(0, inv.totalAmount - totalPaid);

    const linkedTenants = await db
      .select({
        fullName: tenants.fullName,
        phone: tenants.phone,
        userId: tenants.userId,
        email: users.email,
      })
      .from(contractTenants)
      .innerJoin(tenants, eq(tenants.id, contractTenants.tenantId))
      .leftJoin(users, eq(users.id, tenants.userId))
      .where(eq(contractTenants.contractId, inv.contractId));

    const subject = `Nhắc nộp tiền Phòng ${inv.roomNumber} (${inv.propertyName})`;
    const body = `Hóa đơn kỳ ${inv.billingPeriodStart} Phòng ${inv.roomNumber} đã quá hạn ${daysPastDue} ngày (hạn ${inv.dueDate}). Số tiền cần thanh toán: ${formatCurrency(remaining)}.`;

    if (linkedTenants.length === 0) {
      await recordLog({
        ownerId: inv.ownerId,
        recipientUserId: null,
        recipientContact: "Chưa gán khách thuê",
        reminderType: "overdue_invoice",
        channel: "email",
        targetId: inv.invoiceId,
        status: "failed",
        messagePreview: body,
        errorMessage: "Hợp đồng chưa có khách thuê liên kết để gửi nhắc nợ.",
      });
      continue;
    }

    for (const t of linkedTenants) {
      const prefs = t.userId
        ? await getNotificationChannelPreferences(t.userId)
        : { emailEnabled: true, zaloEnabled: Boolean(t.phone), inAppEnabled: false, zaloPhone: t.phone };

      const selectedChannels: ReminderChannel[] = [];
      if (prefs.inAppEnabled) selectedChannels.push("in_app");
      if (prefs.emailEnabled) selectedChannels.push("email");
      if (prefs.zaloEnabled) selectedChannels.push("zalo");

      for (const ch of selectedChannels) {
        const contact =
          ch === "email"
            ? (t.email ?? null)
            : ch === "zalo"
              ? (prefs.zaloPhone ?? t.phone ?? null)
              : (t.email ?? t.fullName);

        const res = await dispatchChannelMessage({
          channel: ch,
          contact,
          subject,
          message: body,
          recipientUserId: t.userId,
          link: "/#invoices",
          type: "invoice",
        });

        await recordLog({
          ownerId: inv.ownerId,
          recipientUserId: t.userId,
          recipientContact: contact || t.fullName,
          reminderType: "overdue_invoice",
          channel: ch,
          targetId: inv.invoiceId,
          status: res.ok ? "sent" : "failed",
          messagePreview: body,
          errorMessage: res.ok ? null : res.error,
        });
      }
    }
  }

  // 2. Active contracts expiring within <= expiryDays (default 30 days)
  const contractQuery = db
    .select({
      contractId: contracts.id,
      endDate: contracts.endDate,
      roomNumber: rooms.roomNumber,
      propertyName: properties.name,
      ownerId: properties.ownerId,
      ownerEmail: users.email,
      ownerPhone: users.phone,
    })
    .from(contracts)
    .innerJoin(rooms, eq(rooms.id, contracts.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .innerJoin(users, eq(users.id, properties.ownerId));

  const cRows = options.ownerId
    ? await contractQuery.where(and(eq(properties.ownerId, options.ownerId), eq(contracts.status, "active")))
    : await contractQuery.where(eq(contracts.status, "active"));

  for (const c of cRows) {
    if (!c.endDate) continue;
    const endObj = new Date(`${c.endDate}T00:00:00Z`);
    const daysRemaining = diffDays(endObj, now);
    if (daysRemaining < 0 || daysRemaining > expiryDays) continue;

    expiringContractsMatched += 1;
    const ownerPrefs = await getNotificationChannelPreferences(c.ownerId);
    const subject = `Cảnh báo sắp hết hạn HĐ Phòng ${c.roomNumber}`;
    const body = `Hợp đồng Phòng ${c.roomNumber} (${c.propertyName}) sẽ hết hạn vào ngày ${c.endDate} (còn ${daysRemaining} ngày). Vui lòng trao đổi gia hạn hoặc thanh lý với khách.`;

    const channels: ReminderChannel[] = [];
    if (ownerPrefs.inAppEnabled) channels.push("in_app");
    if (ownerPrefs.emailEnabled) channels.push("email");
    if (ownerPrefs.zaloEnabled) channels.push("zalo");

    for (const ch of channels) {
      const contact =
        ch === "email"
          ? c.ownerEmail
          : ch === "zalo"
            ? (ownerPrefs.zaloPhone ?? c.ownerPhone ?? null)
            : c.ownerEmail;

      const res = await dispatchChannelMessage({
        channel: ch,
        contact,
        subject,
        message: body,
        recipientUserId: c.ownerId,
        link: "/contracts",
        type: "system",
      });

      await recordLog({
        ownerId: c.ownerId,
        recipientUserId: c.ownerId,
        recipientContact: contact || c.ownerEmail,
        reminderType: "contract_expiry",
        channel: ch,
        targetId: c.contractId,
        status: res.ok ? "sent" : "failed",
        messagePreview: body,
        errorMessage: res.ok ? null : res.error,
      });
    }
  }

  return {
    overdueDaysThreshold: overdueDays,
    contractExpiryDaysThreshold: expiryDays,
    overdueInvoicesMatched,
    expiringContractsMatched,
    sentCount,
    failedCount,
    logs: createdLogs,
  };
}

export async function listReminderLogs(
  userId: string,
  role: string,
): Promise<ReminderLogDto[]> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà và quản lý mới có quyền xem nhật ký nhắc nợ.", []);
  }
  const db = getDatabase();

  let targetOwnerIds: string[] = [userId];
  if (role === "manager") {
    const props = await db
      .select({ ownerId: properties.ownerId })
      .from(propertyMembers)
      .innerJoin(properties, eq(properties.id, propertyMembers.propertyId))
      .where(and(eq(propertyMembers.userId, userId), eq(propertyMembers.status, "active")));
    targetOwnerIds = [...new Set(props.map((p) => p.ownerId))];
    if (targetOwnerIds.length === 0) return [];
  }

  const rows = await db
    .select()
    .from(reminderLogs)
    .where(inArray(reminderLogs.ownerId, targetOwnerIds))
    .orderBy(desc(reminderLogs.createdAt))
    .limit(100);

  return rows.map((r) => ({
    id: r.id,
    ownerId: r.ownerId,
    recipientUserId: r.recipientUserId,
    recipientContact: r.recipientContact,
    reminderType: r.reminderType as ReminderType,
    channel: r.channel as ReminderChannel,
    targetId: r.targetId,
    status: r.status as ReminderStatus,
    messagePreview: r.messagePreview,
    errorMessage: r.errorMessage,
    sentAt: r.sentAt ? r.sentAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));
}
