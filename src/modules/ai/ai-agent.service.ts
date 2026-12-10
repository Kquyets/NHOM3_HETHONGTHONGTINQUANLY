import { and, desc, eq, inArray } from "drizzle-orm";
import { AppError } from "../../errors/app-error";
import { getDatabase } from "../../lib/database/client";
import {
  aiActionDrafts,
  aiActionLogs,
  contracts,
  contractTenants,
  invoices,
  properties,
  rooms,
  tenants,
} from "../../lib/database/schema";
import { formatCurrency } from "../../utils/format";
import { batchGenerateInvoices } from "../invoices/invoice.service";
import { updateMaintenanceStatus, type MaintenanceStatus } from "../maintenance/maintenance.service";
import { dispatchChannelMessage } from "../notifications/reminder.service";
import { listProperties } from "../properties/property.service";
import {
  toolLookupMaintenanceRequests,
  toolLookupUnpaidInvoices,
  type AuthContext,
} from "./ai-tools";

export type AiActionType =
  | "draft_monthly_invoices"
  | "draft_debt_reminders"
  | "triage_maintenance";

export type AiDraftStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "executed"
  | "failed";

export type AiActionDraftDto = {
  id: string;
  actionType: AiActionType;
  prompt: string;
  previewSummary: string;
  previewPayload: Record<string, unknown>;
  status: AiDraftStatus;
  executionResult: Record<string, unknown> | null;
  approvedAt: string | null;
  createdAt: string;
};

export type AiActionLogDto = {
  id: string;
  draftId: string | null;
  actorUserId: string;
  actionType: string;
  event: string;
  detail: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

function normalizeViText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function detectWriteAgentIntent(message: string): AiActionType | null {
  const norm = normalizeViText(message);

  // 1. Draft monthly invoices ("lập hóa đơn tháng 12 cho nhà A", "soạn hóa đơn", "tạo hóa đơn")
  if (
    /(lap|tao|soan|sinh|xuat)\s+.*hoa\s*don/.test(norm) ||
    /hoa\s*don\s+thang\s*\d{1,2}/.test(norm)
  ) {
    if (!/(xem|tra cuu|danh sach|bao nhieu|nhung ai|chua thanh toan)/.test(norm)) {
      return "draft_monthly_invoices";
    }
  }

  // 2. Draft debt reminders ("soạn tin nhắc nợ", "gửi nhắc nợ", "nhắc nợ các phòng")
  if (
    /(soan|gui|lap|tao)\s+.*nhac\s*no/.test(norm) ||
    /(nhac\s*no|nhac\s*dong\s*tien).*(phong|khach|hoa\s*don|tat\s*ca)/.test(norm)
  ) {
    return "draft_debt_reminders";
  }

  // 3. Triage & assign maintenance ("phân loại và gán yêu cầu sửa chữa", "xử lý sự cố", "gán thợ")
  if (
    /(phan\s*loai|gan|dieu\s*phoi|xu\s*ly)\s+.*(sua\s*chua|su\s*co|bao\s*tri)/.test(norm) ||
    /gan\s+tho/.test(norm)
  ) {
    return "triage_maintenance";
  }

  return null;
}

function extractMonthAndYear(message: string): { month: number; year: number } {
  const now = new Date();
  const norm = normalizeViText(message);
  const monthMatch = norm.match(/thang\s*(\d{1,2})/);
  const yearMatch = norm.match(/nam\s*(\d{4})|\/(\d{4})/);

  const parsedMonth = monthMatch ? Number.parseInt(monthMatch[1], 10) : now.getMonth() + 1;
  const month = parsedMonth >= 1 && parsedMonth <= 12 ? parsedMonth : now.getMonth() + 1;
  const parsedYear = yearMatch
    ? Number.parseInt(yearMatch[1] || yearMatch[2], 10)
    : now.getFullYear();
  const year = parsedYear >= 2020 && parsedYear <= 2035 ? parsedYear : now.getFullYear();

  return { month, year };
}

function classifyMaintenanceIssue(title: string): {
  categoryLabel: string;
  priority: "high" | "medium" | "low";
  suggestedContractor: string;
} {
  const norm = normalizeViText(title);
  if (/(dien|den|o cam|cau dao|mat dien|chay|chap)/.test(norm)) {
    return {
      categoryLabel: "Điện & Chiếu sáng",
      priority: "high",
      suggestedContractor: "Đội kỹ thuật Điện (Anh Minh)",
    };
  }
  if (/(nuoc|ong|bon cau|voi|ro ri|tac|thoat|bom)/.test(norm)) {
    return {
      categoryLabel: "Cấp thoát nước",
      priority: "high",
      suggestedContractor: "Thợ Điện nước (Anh Hùng)",
    };
  }
  if (/(dieu hoa|may lanh|tu lanh|nong lanh|may giat)/.test(norm)) {
    return {
      categoryLabel: "Thiết bị Điện lạnh",
      priority: "medium",
      suggestedContractor: "Trung tâm Điện lạnh Tân Phát",
    };
  }
  if (/(cua|khoa|tuong|son|tran|mai|ban le)/.test(norm)) {
    return {
      categoryLabel: "Kết cấu & Khóa cửa",
      priority: "medium",
      suggestedContractor: "Thợ Cơ khí & Mộc (Anh Tuấn)",
    };
  }
  return {
    categoryLabel: "Bảo trì chung",
    priority: "low",
    suggestedContractor: "Nhân viên bảo trì nội bộ",
  };
}

async function appendAuditLog(params: {
  draftId: string | null;
  actorUserId: string;
  actionType: string;
  event: "proposed" | "approved" | "rejected" | "executed" | "failed";
  detail: string;
  metadata?: Record<string, unknown>;
}) {
  const db = getDatabase();
  await db.insert(aiActionLogs).values({
    draftId: params.draftId,
    actorUserId: params.actorUserId,
    actionType: params.actionType,
    event: params.event,
    detail: params.detail,
    metadata: params.metadata ?? null,
  });
}

function mapDraftRow(row: typeof aiActionDrafts.$inferSelect): AiActionDraftDto {
  return {
    id: row.id,
    actionType: row.actionType as AiActionType,
    prompt: row.prompt,
    previewSummary: row.previewSummary,
    previewPayload: (row.previewPayload ?? {}) as Record<string, unknown>,
    status: row.status as AiDraftStatus,
    executionResult: (row.executionResult ?? null) as Record<string, unknown> | null,
    approvedAt: row.approvedAt ? row.approvedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function proposeAiActionDraft(
  ctx: AuthContext,
  prompt: string,
  actionTypeOverride?: AiActionType,
): Promise<{
  reply: string;
  toolsUsed: string[];
  suggestions: string[];
  actionDraft: AiActionDraftDto;
}> {
  if (ctx.role !== "owner" && ctx.role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới được đề xuất tác vụ ghi dữ liệu.", []);
  }

  const actionType = actionTypeOverride ?? detectWriteAgentIntent(prompt);
  if (!actionType) {
    throw new AppError("VALIDATION_ERROR", "Không nhận diện được hành động cần lập bản nháp.", []);
  }

  const db = getDatabase();

  if (actionType === "draft_monthly_invoices") {
    const { month, year } = extractMonthAndYear(prompt);
    const mm = String(month).padStart(2, "0");
    const billingPeriodStart = `${year}-${mm}-01`;
    const dueDate = `${year}-${mm}-10`;

    const allProps = await listProperties(ctx.userId, ctx.role);
    const normPrompt = normalizeViText(prompt);

    const matchedProps = allProps.filter((p) => {
      const normName = normalizeViText(p.name);
      return normPrompt.includes(normName) || normPrompt.includes(normName.replace(/^nha\s+/, ""));
    });
    const targetProps = matchedProps.length > 0 ? matchedProps : allProps;

    const previewItems: Array<{
      propertyId: string;
      propertyName: string;
      activeContractCount: number;
      existingInvoiceCount: number;
      roomsToBill: Array<{ roomNumber: string; monthlyRent: number }>;
      estimatedRentTotal: number;
    }> = [];

    for (const prop of targetProps) {
      const activeContracts = await db
        .select({
          contractId: contracts.id,
          roomNumber: rooms.roomNumber,
          monthlyRent: contracts.monthlyRentSnapshot,
        })
        .from(contracts)
        .innerJoin(rooms, eq(rooms.id, contracts.roomId))
        .where(and(eq(rooms.propertyId, prop.id), eq(contracts.status, "active")));

      const contractIds = activeContracts.map((c) => c.contractId);
      const existingInvoices =
        contractIds.length > 0
          ? await db
              .select({ contractId: invoices.contractId })
              .from(invoices)
              .where(
                and(
                  inArray(invoices.contractId, contractIds),
                  eq(invoices.billingPeriodStart, billingPeriodStart),
                ),
              )
          : [];
      const existingSet = new Set(existingInvoices.map((e) => e.contractId));
      const roomsToBill = activeContracts
        .filter((c) => !existingSet.has(c.contractId))
        .map((c) => ({ roomNumber: c.roomNumber, monthlyRent: c.monthlyRent }));

      previewItems.push({
        propertyId: prop.id,
        propertyName: prop.name,
        activeContractCount: activeContracts.length,
        existingInvoiceCount: existingSet.size,
        roomsToBill,
        estimatedRentTotal: roomsToBill.reduce((sum, r) => sum + r.monthlyRent, 0),
      });
    }

    const totalNewInvoices = previewItems.reduce((sum, p) => sum + p.roomsToBill.length, 0);
    const totalEstimatedVnd = previewItems.reduce((sum, p) => sum + p.estimatedRentTotal, 0);
    const propLabel =
      targetProps.length > 0 ? targetProps.map((p) => p.name).join(", ") : "Không tìm thấy tòa nhà";

    const previewSummary = `Bản nháp lập ${totalNewInvoices} hóa đơn tháng ${mm}/${year} cho ${propLabel} (dự kiến ${formatCurrency(totalEstimatedVnd)} tiền phòng chưa gồm điện/nước).`;

    const [inserted] = await db
      .insert(aiActionDrafts)
      .values({
        userId: ctx.userId,
        userRole: ctx.role,
        actionType,
        prompt,
        previewSummary,
        previewPayload: {
          billingPeriodStart,
          dueDate,
          month,
          year,
          properties: previewItems,
          totalNewInvoices,
          totalEstimatedVnd,
        },
        status: "pending_approval",
      })
      .returning();

    await appendAuditLog({
      draftId: inserted.id,
      actorUserId: ctx.userId,
      actionType,
      event: "proposed",
      detail: previewSummary,
      metadata: { billingPeriodStart, totalNewInvoices },
    });

    const lines = previewItems.map(
      (p) =>
        `- **${p.propertyName}**: sẽ tạo **${p.roomsToBill.length}** hóa đơn (${p.roomsToBill.map((r) => `P.${r.roomNumber}`).join(", ") || "đã lập đủ"}), ước tính ${formatCurrency(p.estimatedRentTotal)}`,
    );

    const reply =
      `📝 **Bản nháp hành động (Chờ chủ nhà duyệt): Lập hóa đơn tháng ${mm}/${year}**\n\n` +
      `${lines.join("\n")}\n\n` +
      `> ⚠️ **Chưa có dữ liệu nào bị thay đổi.** Vui lòng bấm **Phê duyệt & Thực thi** bên dưới để hệ thống phát hành hóa đơn chính thức.`;

    return {
      reply,
      toolsUsed: ["draft_monthly_invoices"],
      suggestions: ["Xem lịch sử tác vụ AI", "Kiểm tra hóa đơn chưa thanh toán"],
      actionDraft: mapDraftRow(inserted),
    };
  }

  if (actionType === "draft_debt_reminders") {
    const unpaid = await toolLookupUnpaidInvoices(ctx);
    const reminders = unpaid.invoices.map((inv) => ({
      invoiceId: inv.invoiceId,
      roomNumber: inv.roomNumber,
      propertyName: inv.propertyName,
      tenantName: inv.tenantName || "Khách thuê",
      tenantPhone: inv.tenantPhone,
      remainingDebt: inv.remainingDebt,
      message: `[HManagers] Nhắc thanh toán P.${inv.roomNumber} (${inv.propertyName}): số tiền còn nợ ${formatCurrency(inv.remainingDebt)}, hạn đóng ${inv.dueDate || "sớm nhất"}.`,
    }));

    const previewSummary = `Bản nháp soạn ${reminders.length} tin nhắc nợ cho tổng công nợ ${formatCurrency(unpaid.totalDebtAmount)}.`;

    const [inserted] = await db
      .insert(aiActionDrafts)
      .values({
        userId: ctx.userId,
        userRole: ctx.role,
        actionType,
        prompt,
        previewSummary,
        previewPayload: {
          totalReminders: reminders.length,
          totalDebtAmount: unpaid.totalDebtAmount,
          reminders,
        },
        status: "pending_approval",
      })
      .returning();

    await appendAuditLog({
      draftId: inserted.id,
      actorUserId: ctx.userId,
      actionType,
      event: "proposed",
      detail: previewSummary,
      metadata: { totalReminders: reminders.length },
    });

    const sampleLines = reminders
      .slice(0, 6)
      .map(
        (r) =>
          `- **P.${r.roomNumber}** (${r.tenantName}): ${formatCurrency(r.remainingDebt)} — _"${r.message}"_`,
      );

    const reply =
      `📨 **Bản nháp hành động (Chờ chủ nhà duyệt): Soạn tin nhắc nợ (${reminders.length} phòng)**\n\n` +
      (sampleLines.length > 0
        ? `${sampleLines.join("\n")}\n\n`
        : "Hiện không có hóa đơn nào còn nợ để gửi nhắc.\n\n") +
      `> ⚠️ **Chưa có tin nhắn nào được gửi đi.** Bấm **Phê duyệt & Thực thi** để gửi nhắc nợ thực tế.`;

    return {
      reply,
      toolsUsed: ["draft_debt_reminders"],
      suggestions: ["Xem hóa đơn quá hạn", "Thống kê doanh thu tháng này"],
      actionDraft: mapDraftRow(inserted),
    };
  }

  // triage_maintenance
  const pending = await toolLookupMaintenanceRequests(ctx, { status: "pending" });
  const items = pending.requests.map((req) => {
    const classification = classifyMaintenanceIssue(req.title);
    return {
      requestId: req.id,
      propertyName: req.propertyName,
      roomNumber: req.roomNumber,
      title: req.title,
      categoryLabel: classification.categoryLabel,
      priority: classification.priority,
      suggestedContractor: classification.suggestedContractor,
      targetStatus: "in_progress" as MaintenanceStatus,
      triageNote: `AI phân loại: ${classification.categoryLabel} (${classification.priority}) -> Giao ${classification.suggestedContractor}`,
    };
  });

  const previewSummary = `Bản nháp phân loại & gán thợ cho ${items.length} yêu cầu sửa chữa đang chờ.`;

  const [inserted] = await db
    .insert(aiActionDrafts)
    .values({
      userId: ctx.userId,
      userRole: ctx.role,
      actionType,
      prompt,
      previewSummary,
      previewPayload: {
        totalRequests: items.length,
        items,
      },
      status: "pending_approval",
    })
    .returning();

  await appendAuditLog({
    draftId: inserted.id,
    actorUserId: ctx.userId,
    actionType,
    event: "proposed",
    detail: previewSummary,
    metadata: { totalRequests: items.length },
  });

  const triageLines = items.map(
    (item) =>
      `- **P.${item.roomNumber}** (${item.title}): [${item.categoryLabel}] → Gán **${item.suggestedContractor}**`,
  );

  const reply =
    `🛠️ **Bản nháp hành động (Chờ chủ nhà duyệt): Phân loại & Gán sửa chữa (${items.length} phiếu)**\n\n` +
    (triageLines.length > 0
      ? `${triageLines.join("\n")}\n\n`
      : "Không có yêu cầu sửa chữa nào ở trạng thái chờ xử lý.\n\n") +
    `> ⚠️ **Trạng thái sự cố chưa bị thay đổi.** Bấm **Phê duyệt & Thực thi** để xác nhận gán xử lý.`;

  return {
    reply,
    toolsUsed: ["triage_maintenance"],
    suggestions: ["Xem tất cả sự cố bảo trì", "Danh sách phòng đang bảo trì"],
    actionDraft: mapDraftRow(inserted),
  };
}

export async function approveAiActionDraft(
  userId: string,
  role: string,
  draftId: string,
): Promise<AiActionDraftDto> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới được duyệt hành động AI.", []);
  }

  const db = getDatabase();
  const [draft] = await db
    .select()
    .from(aiActionDrafts)
    .where(and(eq(aiActionDrafts.id, draftId), eq(aiActionDrafts.userId, userId)))
    .limit(1);

  if (!draft) {
    throw new AppError("NOT_FOUND", "Không tìm thấy bản nháp hành động AI.", []);
  }
  if (draft.status !== "pending_approval") {
    throw new AppError("CONFLICT", "Bản nháp này đã được xử lý trước đó.", []);
  }

  await appendAuditLog({
    draftId: draft.id,
    actorUserId: userId,
    actionType: draft.actionType,
    event: "approved",
    detail: `Đã duyệt thực thi: ${draft.previewSummary}`,
  });

  const payload = (draft.previewPayload ?? {}) as Record<string, unknown>;
  let executionResult: Record<string, unknown> = {};

  try {
    if (draft.actionType === "draft_monthly_invoices") {
      const billingPeriodStart = String(payload.billingPeriodStart ?? "");
      const dueDate = typeof payload.dueDate === "string" ? payload.dueDate : null;
      const propsList = Array.isArray(payload.properties)
        ? (payload.properties as Array<{ propertyId: string; propertyName: string }>)
        : [];

      let generatedCount = 0;
      let skippedCount = 0;
      const perProperty: Array<{ propertyName: string; generatedCount: number; skippedCount: number }> =
        [];

      for (const prop of propsList) {
        const res = await batchGenerateInvoices(userId, role, {
          propertyId: prop.propertyId,
          billingPeriodStart,
          dueDate,
        });
        generatedCount += res.generatedCount;
        skippedCount += res.skippedCount;
        perProperty.push({
          propertyName: prop.propertyName,
          generatedCount: res.generatedCount,
          skippedCount: res.skippedCount,
        });
      }
      executionResult = { generatedCount, skippedCount, perProperty };
    } else if (draft.actionType === "draft_debt_reminders") {
      const reminders = Array.isArray(payload.reminders)
        ? (payload.reminders as Array<{
            invoiceId: string;
            roomNumber: string;
            tenantPhone: string | null;
            message: string;
          }>)
        : [];
      let sentCount = 0;
      let failedCount = 0;

      // Resolve primary tenant userId if linked via contract
      for (const rem of reminders) {
        const [invRow] = await db
          .select({ contractId: invoices.contractId })
          .from(invoices)
          .where(eq(invoices.id, rem.invoiceId))
          .limit(1);

        let recipientUserId: string | null = null;
        if (invRow) {
          const [primaryTenant] = await db
            .select({ userId: tenants.userId })
            .from(contractTenants)
            .innerJoin(tenants, eq(tenants.id, contractTenants.tenantId))
            .where(eq(contractTenants.contractId, invRow.contractId))
            .limit(1);
          recipientUserId = primaryTenant?.userId ?? null;
        }

        const delivery = await dispatchChannelMessage({
          channel: recipientUserId ? "in_app" : "zalo",
          contact: rem.tenantPhone,
          subject: `Nhắc thanh toán Phòng ${rem.roomNumber}`,
          message: rem.message,
          recipientUserId,
          link: "/invoices",
          type: "invoice",
        });
        if (delivery.ok) sentCount++;
        else failedCount++;
      }

      executionResult = { sentCount, failedCount, totalAttempted: reminders.length };
    } else if (draft.actionType === "triage_maintenance") {
      const items = Array.isArray(payload.items)
        ? (payload.items as Array<{
            requestId: string;
            suggestedContractor: string;
            targetStatus: MaintenanceStatus;
            triageNote: string;
          }>)
        : [];
      let updatedCount = 0;
      for (const item of items) {
        await updateMaintenanceStatus(userId, role, item.requestId, {
          status: item.targetStatus,
          contractorName: item.suggestedContractor,
          resolutionNotes: item.triageNote,
        });
        updatedCount++;
      }
      executionResult = { updatedCount };
    }

    const now = new Date();
    const [updated] = await db
      .update(aiActionDrafts)
      .set({
        status: "executed",
        executionResult,
        approvedByUserId: userId,
        approvedAt: now,
      })
      .where(eq(aiActionDrafts.id, draftId))
      .returning();

    await appendAuditLog({
      draftId: draft.id,
      actorUserId: userId,
      actionType: draft.actionType,
      event: "executed",
      detail: `Thực thi thành công: ${draft.previewSummary}`,
      metadata: executionResult,
    });

    return mapDraftRow(updated);
  } catch (err) {
    await db
      .update(aiActionDrafts)
      .set({
        status: "failed",
        executionResult: { error: err instanceof Error ? err.message : "Lỗi thực thi" },
      })
      .where(eq(aiActionDrafts.id, draftId));

    await appendAuditLog({
      draftId: draft.id,
      actorUserId: userId,
      actionType: draft.actionType,
      event: "failed",
      detail: err instanceof Error ? err.message : "Thực thi thất bại",
    });
    throw err;
  }
}

export async function rejectAiActionDraft(
  userId: string,
  role: string,
  draftId: string,
  reason?: string,
): Promise<AiActionDraftDto> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới được từ chối hành động AI.", []);
  }

  const db = getDatabase();
  const [draft] = await db
    .select()
    .from(aiActionDrafts)
    .where(and(eq(aiActionDrafts.id, draftId), eq(aiActionDrafts.userId, userId)))
    .limit(1);

  if (!draft) {
    throw new AppError("NOT_FOUND", "Không tìm thấy bản nháp hành động AI.", []);
  }
  if (draft.status !== "pending_approval") {
    throw new AppError("CONFLICT", "Bản nháp này đã được xử lý trước đó.", []);
  }

  const now = new Date();
  const [updated] = await db
    .update(aiActionDrafts)
    .set({
      status: "rejected",
      executionResult: reason ? { reason } : { reason: "Người dùng hủy bỏ" },
      approvedByUserId: userId,
      approvedAt: now,
    })
    .where(eq(aiActionDrafts.id, draftId))
    .returning();

  await appendAuditLog({
    draftId: draft.id,
    actorUserId: userId,
    actionType: draft.actionType,
    event: "rejected",
    detail: reason ? `Từ chối: ${reason}` : `Từ chối bản nháp: ${draft.previewSummary}`,
  });

  return mapDraftRow(updated);
}

export async function listAiActionHistory(userId: string, limit = 30): Promise<{
  drafts: AiActionDraftDto[];
  logs: AiActionLogDto[];
}> {
  const db = getDatabase();
  const [draftRows, logRows] = await Promise.all([
    db
      .select()
      .from(aiActionDrafts)
      .where(eq(aiActionDrafts.userId, userId))
      .orderBy(desc(aiActionDrafts.createdAt))
      .limit(limit),
    db
      .select()
      .from(aiActionLogs)
      .where(eq(aiActionLogs.actorUserId, userId))
      .orderBy(desc(aiActionLogs.createdAt))
      .limit(limit),
  ]);

  return {
    drafts: draftRows.map(mapDraftRow),
    logs: logRows.map((l) => ({
      id: l.id,
      draftId: l.draftId,
      actorUserId: l.actorUserId,
      actionType: l.actionType,
      event: l.event,
      detail: l.detail,
      metadata: (l.metadata ?? null) as Record<string, unknown> | null,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}
