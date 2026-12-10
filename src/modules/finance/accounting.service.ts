import { and, desc, eq, inArray } from "drizzle-orm";
import { AppError } from "../../errors/app-error";
import { getDatabase } from "../../lib/database/client";
import {
  bankWebhookLogs,
  contracts,
  contractTenants,
  invoices,
  ledgerEntries,
  ledgerLines,
  maintenanceRequests,
  payments,
  properties,
  rooms,
  tenants,
} from "../../lib/database/schema";
import { listInvoices } from "../invoices/invoice.service";
import { listProperties } from "../properties/property.service";

export type LedgerEntryType =
  | "rent_payment"
  | "deposit_receive"
  | "deposit_refund"
  | "maintenance_expense"
  | "adjustment";

export type JournalLineInput = {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  tenantId?: string | null;
};

export type LedgerLineDto = {
  id: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  tenantId: string | null;
};

export type LedgerEntryDto = {
  id: string;
  propertyId: string | null;
  entryDate: string;
  entryType: LedgerEntryType;
  referenceId: string | null;
  description: string;
  totalDebit: number;
  totalCredit: number;
  lines: LedgerLineDto[];
};

export type AccountTrialBalanceDto = {
  accountCode: string;
  accountName: string;
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
};

export type GeneralLedgerReportDto = {
  from: string | null;
  to: string | null;
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  entryCount: number;
  trialBalance: AccountTrialBalanceDto[];
  entries: LedgerEntryDto[];
};

export type TenantUnpaidInvoiceItem = {
  invoiceId: string;
  propertyName: string;
  roomNumber: string;
  billingPeriodStart: string;
  dueDate: string | null;
  status: string;
  totalAmount: number;
  paidAmount: number;
  remainingDebt: number;
  daysOverdue: number;
};

export type TenantReceivableSummary = {
  tenantKey: string;
  tenantName: string;
  tenantPhone: string | null;
  roomNumber: string;
  propertyName: string;
  unpaidInvoiceCount: number;
  totalReceivableVnd: number;
  invoices: TenantUnpaidInvoiceItem[];
};

export type TenantReceivablesReportDto = {
  totalReceivableVnd: number;
  unpaidInvoiceCount: number;
  tenantCount: number;
  tenants: TenantReceivableSummary[];
  unpaidInvoices: TenantUnpaidInvoiceItem[];
};

export async function recordDoubleEntryJournal(input: {
  ownerId: string;
  propertyId?: string | null;
  entryDate?: Date;
  entryType: LedgerEntryType;
  referenceId?: string | null;
  description: string;
  lines: JournalLineInput[];
}): Promise<string> {
  if (!input.lines || input.lines.length < 2) {
    throw new AppError("VALIDATION_ERROR", "Bút toán kép phải có ít nhất 2 dòng (Nợ và Có).", []);
  }

  let totalDebit = 0;
  let totalCredit = 0;
  for (const line of input.lines) {
    if (!Number.isInteger(line.debit) || !Number.isInteger(line.credit) || line.debit < 0 || line.credit < 0) {
      throw new AppError("VALIDATION_ERROR", "Số tiền Nợ/Có phải là số nguyên không âm.", []);
    }
    if (line.debit === 0 && line.credit === 0) {
      throw new AppError("VALIDATION_ERROR", "Mỗi dòng bút toán phải có Nợ > 0 hoặc Có > 0.", []);
    }
    totalDebit += line.debit;
    totalCredit += line.credit;
  }

  if (totalDebit <= 0 || totalDebit !== totalCredit) {
    throw new AppError(
      "BUSINESS_RULE_ERROR",
      `Bút toán không cân đối: Tổng Nợ (${totalDebit}) khác Tổng Có (${totalCredit}).`,
      [],
    );
  }

  const db = getDatabase();
  const [entry] = await db
    .insert(ledgerEntries)
    .values({
      ownerId: input.ownerId,
      propertyId: input.propertyId ?? null,
      entryDate: input.entryDate ?? new Date(),
      entryType: input.entryType,
      referenceId: input.referenceId ?? null,
      description: input.description,
    })
    .returning({ id: ledgerEntries.id });

  await db.insert(ledgerLines).values(
    input.lines.map((line) => ({
      entryId: entry.id,
      accountCode: line.accountCode,
      accountName: line.accountName,
      debit: line.debit,
      credit: line.credit,
      tenantId: line.tenantId ?? null,
    })),
  );

  return entry.id;
}

export function buildRentPaymentLines(amount: number, tenantId?: string | null): JournalLineInput[] {
  return [
    { accountCode: "111", accountName: "Tiền mặt / Ngân hàng", debit: amount, credit: 0, tenantId },
    { accountCode: "511", accountName: "Doanh thu cho thuê & dịch vụ", debit: 0, credit: amount, tenantId },
  ];
}

export function buildDepositReceiveLines(amount: number, tenantId?: string | null): JournalLineInput[] {
  return [
    { accountCode: "111", accountName: "Tiền mặt / Ngân hàng", debit: amount, credit: 0, tenantId },
    { accountCode: "344", accountName: "Tiền cọc giữ của khách thuê", debit: 0, credit: amount, tenantId },
  ];
}

export function buildDepositRefundLines(amount: number, tenantId?: string | null): JournalLineInput[] {
  return [
    { accountCode: "344", accountName: "Hoàn trả tiền cọc khách thuê", debit: amount, credit: 0, tenantId },
    { accountCode: "111", accountName: "Tiền mặt / Ngân hàng", debit: 0, credit: amount, tenantId },
  ];
}

export function buildMaintenanceExpenseLines(amount: number): JournalLineInput[] {
  return [
    { accountCode: "642", accountName: "Chi phí sửa chữa & bảo trì", debit: amount, credit: 0 },
    { accountCode: "111", accountName: "Tiền mặt / Ngân hàng", debit: 0, credit: amount },
  ];
}

export async function syncLedgerFromOperations(
  userId: string,
  role: string,
): Promise<{ syncedCount: number }> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới được đồng bộ sổ cái.", []);
  }

  const userProps = await listProperties(userId, role);
  if (userProps.length === 0) return { syncedCount: 0 };

  const ownerId = role === "owner" ? userId : userProps[0].ownerId;
  const propIds = userProps.map((p) => p.id);
  const db = getDatabase();

  const existingRefsRows = await db
    .select({
      entryType: ledgerEntries.entryType,
      referenceId: ledgerEntries.referenceId,
    })
    .from(ledgerEntries)
    .where(eq(ledgerEntries.ownerId, ownerId));

  const existingKeys = new Set(
    existingRefsRows.map((r) => `${r.entryType}:${r.referenceId ?? ""}`),
  );

  let syncedCount = 0;

  // 1. Sync payments -> rent_payment
  const payRows = await db
    .select({
      paymentId: payments.id,
      amount: payments.amount,
      paidAt: payments.paidAt,
      propertyId: properties.id,
      roomNumber: rooms.roomNumber,
      billingPeriodStart: invoices.billingPeriodStart,
      invoiceStatus: invoices.status,
    })
    .from(payments)
    .innerJoin(invoices, eq(invoices.id, payments.invoiceId))
    .innerJoin(contracts, eq(contracts.id, invoices.contractId))
    .innerJoin(rooms, eq(rooms.id, contracts.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(inArray(properties.id, propIds));

  for (const p of payRows) {
    if (p.invoiceStatus === "cancelled" || p.amount <= 0) continue;
    const key = `rent_payment:${p.paymentId}`;
    if (existingKeys.has(key)) continue;

    await recordDoubleEntryJournal({
      ownerId,
      propertyId: p.propertyId,
      entryDate: new Date(p.paidAt),
      entryType: "rent_payment",
      referenceId: p.paymentId,
      description: `Thu tiền hóa đơn P.${p.roomNumber} kỳ ${p.billingPeriodStart}`,
      lines: buildRentPaymentLines(p.amount),
    });
    existingKeys.add(key);
    syncedCount++;
  }

  // 2. Sync active/ended contract deposits -> deposit_receive (+ deposit_refund when ended)
  const contractRows = await db
    .select({
      contractId: contracts.id,
      depositSnapshot: contracts.depositSnapshot,
      depositRefundAmount: contracts.depositRefundAmount,
      status: contracts.status,
      startDate: contracts.startDate,
      endDate: contracts.endDate,
      propertyId: properties.id,
      roomNumber: rooms.roomNumber,
    })
    .from(contracts)
    .innerJoin(rooms, eq(rooms.id, contracts.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(inArray(properties.id, propIds));

  for (const c of contractRows) {
    if (c.depositSnapshot > 0 && c.status !== "cancelled" && c.status !== "draft") {
      const recvKey = `deposit_receive:${c.contractId}`;
      if (!existingKeys.has(recvKey)) {
        await recordDoubleEntryJournal({
          ownerId,
          propertyId: c.propertyId,
          entryDate: new Date(c.startDate),
          entryType: "deposit_receive",
          referenceId: c.contractId,
          description: `Nhận tiền cọc hợp đồng P.${c.roomNumber}`,
          lines: buildDepositReceiveLines(c.depositSnapshot),
        });
        existingKeys.add(recvKey);
        syncedCount++;
      }

      const refundAmt = c.depositRefundAmount ?? c.depositSnapshot;
      if (c.status === "ended" && refundAmt > 0) {
        const refundKey = `deposit_refund:${c.contractId}`;
        if (!existingKeys.has(refundKey)) {
          await recordDoubleEntryJournal({
            ownerId,
            propertyId: c.propertyId,
            entryDate: c.endDate ? new Date(c.endDate) : new Date(),
            entryType: "deposit_refund",
            referenceId: c.contractId,
            description: `Hoàn trả tiền cọc thanh lý HĐ P.${c.roomNumber}`,
            lines: buildDepositRefundLines(refundAmt),
          });
          existingKeys.add(refundKey);
          syncedCount++;
        }
      }
    }
  }

  // 3. Sync resolved maintenance costs -> maintenance_expense
  const maintRows = await db
    .select({
      id: maintenanceRequests.id,
      cost: maintenanceRequests.cost,
      title: maintenanceRequests.title,
      resolvedAt: maintenanceRequests.resolvedAt,
      createdAt: maintenanceRequests.createdAt,
      propertyId: maintenanceRequests.propertyId,
    })
    .from(maintenanceRequests)
    .where(inArray(maintenanceRequests.propertyId, propIds));

  for (const m of maintRows) {
    if (!m.cost || m.cost <= 0) continue;
    const mKey = `maintenance_expense:${m.id}`;
    if (existingKeys.has(mKey)) continue;

    await recordDoubleEntryJournal({
      ownerId,
      propertyId: m.propertyId,
      entryDate: m.resolvedAt ? new Date(m.resolvedAt) : new Date(m.createdAt),
      entryType: "maintenance_expense",
      referenceId: m.id,
      description: `Chi phí sửa chữa: ${m.title}`,
      lines: buildMaintenanceExpenseLines(m.cost),
    });
    existingKeys.add(mKey);
    syncedCount++;
  }

  return { syncedCount };
}

export async function getGeneralLedgerReport(
  userId: string,
  role: string,
  params?: { from?: string; to?: string; propertyId?: string },
): Promise<GeneralLedgerReportDto> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới xem được sổ cái kế toán.", []);
  }

  const userProps = await listProperties(userId, role);
  const ownerId = role === "owner" ? userId : userProps[0]?.ownerId ?? userId;
  const allowedPropIds = new Set(userProps.map((p) => p.id));

  const db = getDatabase();
  const entryRows = await db
    .select()
    .from(ledgerEntries)
    .where(eq(ledgerEntries.ownerId, ownerId))
    .orderBy(desc(ledgerEntries.entryDate));

  const fromDate = params?.from ? new Date(`${params.from}T00:00:00.000Z`) : null;
  const toDate = params?.to ? new Date(`${params.to}T23:59:59.999Z`) : null;

  const filteredEntries = entryRows.filter((e) => {
    if (e.propertyId && allowedPropIds.size > 0 && !allowedPropIds.has(e.propertyId)) {
      return false;
    }
    if (params?.propertyId && params.propertyId !== "all" && e.propertyId !== params.propertyId) {
      return false;
    }
    const d = new Date(e.entryDate);
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  });

  if (filteredEntries.length === 0) {
    return {
      from: params?.from ?? null,
      to: params?.to ?? null,
      totalDebit: 0,
      totalCredit: 0,
      isBalanced: true,
      entryCount: 0,
      trialBalance: [],
      entries: [],
    };
  }

  const lineRows = await db
    .select()
    .from(ledgerLines)
    .where(
      inArray(
        ledgerLines.entryId,
        filteredEntries.map((e) => e.id),
      ),
    );

  const linesByEntry = new Map<string, LedgerLineDto[]>();
  const accountMap = new Map<string, AccountTrialBalanceDto>();
  let totalDebit = 0;
  let totalCredit = 0;

  for (const line of lineRows) {
    const dto: LedgerLineDto = {
      id: line.id,
      accountCode: line.accountCode,
      accountName: line.accountName,
      debit: line.debit,
      credit: line.credit,
      tenantId: line.tenantId,
    };
    const list = linesByEntry.get(line.entryId) ?? [];
    list.push(dto);
    linesByEntry.set(line.entryId, list);

    totalDebit += line.debit;
    totalCredit += line.credit;

    const acc = accountMap.get(line.accountCode) ?? {
      accountCode: line.accountCode,
      accountName: line.accountName,
      totalDebit: 0,
      totalCredit: 0,
      netBalance: 0,
    };
    acc.totalDebit += line.debit;
    acc.totalCredit += line.credit;
    acc.netBalance = acc.totalDebit - acc.totalCredit;
    accountMap.set(line.accountCode, acc);
  }

  const entries: LedgerEntryDto[] = filteredEntries.map((e) => {
    const lines = linesByEntry.get(e.id) ?? [];
    return {
      id: e.id,
      propertyId: e.propertyId,
      entryDate: new Date(e.entryDate).toISOString(),
      entryType: e.entryType as LedgerEntryType,
      referenceId: e.referenceId,
      description: e.description,
      totalDebit: lines.reduce((sum, l) => sum + l.debit, 0),
      totalCredit: lines.reduce((sum, l) => sum + l.credit, 0),
      lines,
    };
  });

  return {
    from: params?.from ?? null,
    to: params?.to ?? null,
    totalDebit,
    totalCredit,
    isBalanced: totalDebit === totalCredit,
    entryCount: entries.length,
    trialBalance: Array.from(accountMap.values()).sort((a, b) =>
      a.accountCode.localeCompare(b.accountCode),
    ),
    entries,
  };
}

export async function getTenantReceivablesReport(
  userId: string,
  role: string,
): Promise<TenantReceivablesReportDto> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới xem được công nợ khách thuê.", []);
  }

  const allInvoices = await listInvoices(userId, role);
  const now = new Date();
  const tenantMap = new Map<string, TenantReceivableSummary>();
  const unpaidInvoices: TenantUnpaidInvoiceItem[] = [];

  for (const inv of allInvoices) {
    // Include strictly issued / partially_paid unpaid obligations (exclude paid, cancelled, draft)
    if (inv.status !== "issued" && inv.status !== "partially_paid") {
      continue;
    }

    const paidAmount = inv.paidAmount || 0;
    const remainingDebt = Math.max(0, inv.totalAmount - paidAmount);
    if (remainingDebt <= 0) continue;

    const due = inv.dueDate ? new Date(inv.dueDate) : null;
    const daysOverdue =
      due && now > due ? Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)) : 0;

    const item: TenantUnpaidInvoiceItem = {
      invoiceId: inv.id,
      propertyName: inv.propertyName,
      roomNumber: inv.roomNumber,
      billingPeriodStart: inv.billingPeriodStart,
      dueDate: inv.dueDate,
      status: inv.status,
      totalAmount: inv.totalAmount,
      paidAmount,
      remainingDebt,
      daysOverdue,
    };
    unpaidInvoices.push(item);

    const tenantKey = `${inv.propertyName}::${inv.roomNumber}::${inv.tenantName ?? "Khách thuê"}`;
    const group = tenantMap.get(tenantKey) ?? {
      tenantKey,
      tenantName: inv.tenantName || `Khách P.${inv.roomNumber}`,
      tenantPhone: inv.tenantPhone || null,
      roomNumber: inv.roomNumber,
      propertyName: inv.propertyName,
      unpaidInvoiceCount: 0,
      totalReceivableVnd: 0,
      invoices: [],
    };
    group.unpaidInvoiceCount++;
    group.totalReceivableVnd += remainingDebt;
    group.invoices.push(item);
    tenantMap.set(tenantKey, group);
  }

  const tenantsList = Array.from(tenantMap.values()).sort(
    (a, b) => b.totalReceivableVnd - a.totalReceivableVnd,
  );

  return {
    totalReceivableVnd: unpaidInvoices.reduce((sum, i) => sum + i.remainingDebt, 0),
    unpaidInvoiceCount: unpaidInvoices.length,
    tenantCount: tenantsList.length,
    tenants: tenantsList,
    unpaidInvoices,
  };
}

function parseTransferRoomAndPeriod(content: string): {
  roomHint: string | null;
  billingPeriodHint: string | null;
} {
  // Supports "TT P101 202612", "P.101 2026-12", "Phong 101 12/2026"
  const upper = content.toUpperCase();
  const roomMatch = upper.match(/(?:PHONG|P\.?)\s*([A-Z0-9-]{2,8})/);
  const ymCompact = upper.match(/\b(20\d{2})(0[1-9]|1[0-2])\b/);
  const ymDash = upper.match(/\b(20\d{2})[-/](0[1-9]|1[0-2])\b/);
  const mySlash = upper.match(/\b(0[1-9]|1[0-2])[-/](20\d{2})\b/);

  let billingPeriodHint: string | null = null;
  if (ymCompact) billingPeriodHint = `${ymCompact[1]}-${ymCompact[2]}-01`;
  else if (ymDash) billingPeriodHint = `${ymDash[1]}-${ymDash[2]}-01`;
  else if (mySlash) billingPeriodHint = `${mySlash[2]}-${mySlash[1]}-01`;

  return {
    roomHint: roomMatch ? roomMatch[1] : null,
    billingPeriodHint,
  };
}

export async function reconcileBankWebhook(input: {
  provider: string;
  transactionRef: string;
  transferAmount: number;
  transferContent: string;
  rawPayload?: Record<string, unknown>;
}): Promise<{
  status: "reconciled" | "unmatched" | "duplicate";
  matchedInvoiceId: string | null;
  paymentId: string | null;
  ledgerEntryId: string | null;
  message: string;
}> {
  const provider = (input.provider || "sepay").trim().toLowerCase();
  const transactionRef = (input.transactionRef || "").trim();
  const amount = Math.round(Number(input.transferAmount));

  if (!transactionRef || !Number.isInteger(amount) || amount <= 0) {
    throw new AppError("VALIDATION_ERROR", "Thiếu mã giao dịch hoặc số tiền chuyển khoản hợp lệ.", []);
  }

  const db = getDatabase();

  // Idempotency check
  const [existing] = await db
    .select()
    .from(bankWebhookLogs)
    .where(
      and(
        eq(bankWebhookLogs.provider, provider),
        eq(bankWebhookLogs.transactionRef, transactionRef),
      ),
    )
    .limit(1);

  if (existing) {
    return {
      status: "duplicate",
      matchedInvoiceId: existing.matchedInvoiceId,
      paymentId: null,
      ledgerEntryId: null,
      message: `Giao dịch ${transactionRef} đã được đối soát trước đó.`,
    };
  }

  const { roomHint, billingPeriodHint } = parseTransferRoomAndPeriod(input.transferContent || "");

  const candidateInvoices = await db
    .select({
      invoiceId: invoices.id,
      totalAmount: invoices.totalAmount,
      status: invoices.status,
      billingPeriodStart: invoices.billingPeriodStart,
      roomNumber: rooms.roomNumber,
      propertyId: properties.id,
      ownerId: properties.ownerId,
      contractId: contracts.id,
    })
    .from(invoices)
    .innerJoin(contracts, eq(contracts.id, invoices.contractId))
    .innerJoin(rooms, eq(rooms.id, contracts.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(inArray(invoices.status, ["issued", "partially_paid"]));

  const matched = candidateInvoices.find((inv) => {
    if (billingPeriodHint && inv.billingPeriodStart !== billingPeriodHint) {
      return false;
    }
    if (roomHint) {
      return inv.roomNumber.toUpperCase() === roomHint;
    }
    return false;
  });

  if (!matched) {
    await db.insert(bankWebhookLogs).values({
      provider,
      transactionRef,
      transferAmount: amount,
      transferContent: input.transferContent,
      matchedInvoiceId: null,
      status: "unmatched",
      rawPayload: input.rawPayload ?? null,
    });
    return {
      status: "unmatched",
      matchedInvoiceId: null,
      paymentId: null,
      ledgerEntryId: null,
      message: "Chưa tìm thấy hóa đơn phù hợp nội dung chuyển khoản.",
    };
  }

  const priorPayments = await db
    .select({ amount: payments.amount })
    .from(payments)
    .where(eq(payments.invoiceId, matched.invoiceId));
  const alreadyPaid = priorPayments.reduce((sum, p) => sum + p.amount, 0);
  const remaining = Math.max(0, matched.totalAmount - alreadyPaid);
  const appliedAmount = Math.min(amount, remaining || amount);

  const [payment] = await db
    .insert(payments)
    .values({
      invoiceId: matched.invoiceId,
      amount: appliedAmount,
      paidAt: new Date(),
      method: "bank_transfer",
      reference: transactionRef,
      note: `Tự động đối soát ${provider.toUpperCase()}: ${input.transferContent}`,
    })
    .returning({ id: payments.id });

  const newStatus = alreadyPaid + appliedAmount >= matched.totalAmount ? "paid" : "partially_paid";
  await db
    .update(invoices)
    .set({ status: newStatus, updatedAt: new Date() })
    .where(eq(invoices.id, matched.invoiceId));

  const [ctRow] = await db
    .select({ tenantId: contractTenants.tenantId })
    .from(contractTenants)
    .where(eq(contractTenants.contractId, matched.contractId))
    .limit(1);

  const ledgerEntryId = await recordDoubleEntryJournal({
    ownerId: matched.ownerId,
    propertyId: matched.propertyId,
    entryType: "rent_payment",
    referenceId: payment.id,
    description: `Đối soát CK P.${matched.roomNumber} (${transactionRef})`,
    lines: buildRentPaymentLines(appliedAmount, ctRow?.tenantId ?? null),
  });

  await db.insert(bankWebhookLogs).values({
    provider,
    transactionRef,
    transferAmount: amount,
    transferContent: input.transferContent,
    matchedInvoiceId: matched.invoiceId,
    status: "reconciled",
    rawPayload: input.rawPayload ?? null,
  });

  return {
    status: "reconciled",
    matchedInvoiceId: matched.invoiceId,
    paymentId: payment.id,
    ledgerEntryId,
    message: `Đã khớp thanh toán ${appliedAmount.toLocaleString("vi-VN")} đ cho Phòng ${matched.roomNumber}.`,
  };
}

export async function listRecentBankWebhooks(limit = 20) {
  const db = getDatabase();
  const rows = await db
    .select()
    .from(bankWebhookLogs)
    .orderBy(desc(bankWebhookLogs.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    provider: r.provider,
    transactionRef: r.transactionRef,
    transferAmount: r.transferAmount,
    transferContent: r.transferContent,
    matchedInvoiceId: r.matchedInvoiceId,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  }));
}

export function buildLedgerCsv(report: GeneralLedgerReportDto): string {
  const escape = (v: string | number) => {
    const s = String(v);
    return s.includes(",") || s.includes('"') || s.includes("\n")
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };

  const lines: string[] = [];
  lines.push(
    [
      "Ngày ghi sổ",
      "Nghiệp vụ",
      "Diễn giải",
      "Tài khoản",
      "Tên tài khoản",
      "Phát sinh Nợ (VNĐ)",
      "Phát sinh Có (VNĐ)",
    ]
      .map(escape)
      .join(","),
  );

  for (const entry of report.entries) {
    for (const line of entry.lines) {
      lines.push(
        [
          entry.entryDate.slice(0, 10),
          entry.entryType,
          entry.description,
          line.accountCode,
          line.accountName,
          line.debit,
          line.credit,
        ]
          .map(escape)
          .join(","),
      );
    }
  }

  lines.push(
    ["TỔNG CỘNG", "", "", "", "", report.totalDebit, report.totalCredit].map(escape).join(","),
  );
  return `\uFEFF${lines.join("\n")}`;
}
