"use client";

import type { ElementType } from "react";
import { motion } from "motion/react";
import {
  Buildings,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyDollar,
  Door,
  Printer,
  QrCode,
  Receipt,
  Trash,
  User,
  XCircle,
} from "@phosphor-icons/react";
import { money } from "../../utils/format";
import type { InvoiceRow, InvoiceStatus } from "../../modules/invoices/invoice.service";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.05, ease: "easeOut" as const },
  }),
};

export const INVOICE_STATUS_CONFIG: Record<InvoiceStatus, { label: string; cls: string; Icon: ElementType }> = {
  draft:          { label: "Nháp",              cls: "badge",             Icon: Clock },
  issued:         { label: "Chờ thanh toán",    cls: "badge maintenance", Icon: Clock },
  partially_paid: { label: "Thanh toán 1 phần", cls: "badge maintenance", Icon: CurrencyDollar },
  paid:           { label: "Đã thanh toán",     cls: "badge ready",       Icon: CheckCircle },
  cancelled:      { label: "Đã hủy",            cls: "badge",             Icon: XCircle },
};

interface InvoiceKpiCardsProps {
  totalExpectedRevenue: number;
  totalCollectedRevenue: number;
  totalRemainingDue: number;
  paidCount: number;
  kpiInvoicesCount: number;
  unpaidCount: number;
  selectedMonth: string;
}

export function InvoiceKpiCards({
  totalExpectedRevenue,
  totalCollectedRevenue,
  totalRemainingDue,
  paidCount,
  kpiInvoicesCount,
  unpaidCount,
  selectedMonth,
}: InvoiceKpiCardsProps) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--space-2)", marginBottom: "var(--space-3)" }}>
      <div className="card" style={{ padding: "var(--space-2)" }}>
        <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>Tổng doanh thu dự kiến</div>
        <div style={{ fontSize: "var(--text-xl)", fontWeight: 700, color: "var(--color-primary)" }}>
          {money.format(totalExpectedRevenue)}
        </div>
        <div style={{ fontSize: "11px", color: "var(--color-fg-3)", marginTop: 4 }}>
          {kpiInvoicesCount} hóa đơn ({selectedMonth === "all" ? "Tất cả kỳ" : `Kỳ ${selectedMonth}`})
        </div>
      </div>

      <div className="card" style={{ padding: "var(--space-2)" }}>
        <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>Doanh thu đã ghi nhận</div>
        <div style={{ fontSize: "var(--text-xl)", fontWeight: 700, color: "#10b981" }}>
          {money.format(totalCollectedRevenue)}
        </div>
        <div style={{ fontSize: "11px", color: "var(--color-fg-3)", marginTop: 4 }}>
          {paidCount} hóa đơn đã thanh toán
        </div>
      </div>

      <div className="card" style={{ padding: "var(--space-2)" }}>
        <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>Khoản cần thu</div>
        <div style={{ fontSize: "var(--text-xl)", fontWeight: 700, color: "#f59e0b" }}>
          {money.format(totalRemainingDue)}
        </div>
        <div style={{ fontSize: "11px", color: "var(--color-fg-3)", marginTop: 4 }}>
          {unpaidCount} hóa đơn chưa thu đủ
        </div>
      </div>

      <div className="card" style={{ padding: "var(--space-2)" }}>
        <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>Tỷ lệ thu nợ</div>
        <div style={{ fontSize: "var(--text-xl)", fontWeight: 700, color: totalExpectedRevenue > 0 && totalCollectedRevenue / totalExpectedRevenue >= 0.8 ? "#10b981" : "#3b82f6" }}>
          {totalExpectedRevenue > 0 ? `${Math.round((totalCollectedRevenue / totalExpectedRevenue) * 100)}%` : "0%"}
        </div>
        <div style={{ fontSize: "11px", color: "var(--color-fg-3)", marginTop: 4 }}>
          Đã thu / Tổng dự kiến
        </div>
      </div>
    </div>
  );
}

interface InvoiceTableProps {
  loading: boolean;
  invoices: InvoiceRow[];
  userRole?: string;
  onViewDetail: (invoiceId: string) => void;
  onOpenQr: (invoice: InvoiceRow) => void;
  onOpenPrint: (invoice: InvoiceRow) => void;
  onStartPay: (invoiceId: string, dueAmount: number) => void;
  onDelete: (invoice: InvoiceRow) => void;
}

export function InvoiceTable({
  loading,
  invoices,
  userRole,
  onViewDetail,
  onOpenQr,
  onOpenPrint,
  onStartPay,
  onDelete,
}: InvoiceTableProps) {
  if (loading) {
    return (
      <div className="card" style={{ padding: "var(--space-3)" }}>
        <div className="skeleton" style={{ height: 40, marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 40 }} />
      </div>
    );
  }

  if (invoices.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-icon"><Receipt size={28} /></div>
          <p className="text-muted" style={{ margin: 0 }}>Chưa có hóa đơn nào cho tiêu chí đã chọn.</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} style={{ padding: 0 }}>
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Phòng &amp; Khách thuê</th>
              <th>Kỳ thu / Hạn nộp</th>
              <th>Tổng tiền</th>
              <th>Đã thu</th>
              <th>Cần thu</th>
              <th>Trạng thái</th>
              <th style={{ textAlign: "right" }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv, i) => {
              const cfg = INVOICE_STATUS_CONFIG[inv.status];
              const paid = inv.paidAmount ?? 0;
              const due = Math.max(0, inv.totalAmount - paid);
              return (
                <motion.tr key={inv.id} custom={i} initial="hidden" animate="visible" variants={fadeUp}>
                  <td style={{ fontWeight: 600 }}>
                    <span style={{ display: "flex", flexDirection: "column" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <Door size={13} style={{ color: "var(--color-fg-3)" }} />
                        Phòng {inv.roomNumber}
                      </span>
                      <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 4 }}>
                        <Buildings size={11} />{inv.propertyName}
                      </span>
                      {inv.tenantName && (
                        <span style={{ fontSize: "var(--text-xs)", color: "var(--color-primary)", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                          <User size={11} />{inv.tenantName} {inv.tenantPhone ? `• ${inv.tenantPhone}` : ""}
                        </span>
                      )}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontSize: "var(--text-xs)" }}>
                      <div style={{ fontWeight: 600 }}>Kỳ: {inv.billingPeriodStart}</div>
                      <div className="text-muted">Hạn: {inv.dueDate ?? "—"}</div>
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{money.format(inv.totalAmount)}</td>
                  <td style={{ color: "#10b981", fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>{money.format(paid)}</td>
                  <td style={{ color: due > 0 ? "#f59e0b" : "var(--color-fg-3)", fontVariantNumeric: "tabular-nums", fontWeight: due > 0 ? 700 : 400 }}>
                    {money.format(due)}
                  </td>
                  <td>
                    <span className={cfg.cls} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <cfg.Icon size={10} weight="fill" />{cfg.label}
                    </span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }}
                        onClick={() => onViewDetail(inv.id)}
                      >
                        Chi tiết
                      </button>
                      {inv.status !== "cancelled" && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "4px 8px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
                          onClick={() => onOpenQr(inv)}
                          title="Xem mã VietQR thanh toán"
                        >
                          <QrCode size={13} /> QR
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: "4px 8px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
                        onClick={() => onOpenPrint(inv)}
                        title="In phiếu thu / Xuất PDF (A4)"
                      >
                        <Printer size={13} /> In
                      </button>
                      {inv.status !== "paid" && inv.status !== "cancelled" && (
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: "4px 8px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
                          onClick={() => onStartPay(inv.id, due)}
                        >
                          <CreditCard size={12} /> Thu tiền
                        </button>
                      )}
                      {inv.status === "draft" && userRole === "owner" && (
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ padding: "4px 6px" }}
                          onClick={() => onDelete(inv)}
                          title="Xóa nháp"
                        >
                          <Trash size={12} />
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
