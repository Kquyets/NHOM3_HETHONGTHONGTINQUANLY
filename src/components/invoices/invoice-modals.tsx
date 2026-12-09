"use client";

import { motion } from "motion/react";
import {
  Bank,
  Check,
  Copy,
  CreditCard,
  DownloadSimple,
  Printer,
  QrCode,
  X,
} from "@phosphor-icons/react";
import { buildVietQrUrl, getBankInfo } from "../../utils/vietqr";
import { money } from "../../utils/format";
import type { InvoiceDetail, InvoiceRow } from "../../modules/invoices/invoice.service";

interface InvoiceDetailModalProps {
  invoice: InvoiceDetail;
  onClose: () => void;
  onOpenQr: (invoice: InvoiceDetail) => void;
  onOpenPrint: (invoice: InvoiceDetail) => void;
}

export function InvoiceDetailModal({
  invoice,
  onClose,
  onOpenQr,
  onOpenPrint,
}: InvoiceDetailModalProps) {
  return (
    <motion.div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 16,
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="card"
        style={{ maxWidth: 560, width: "100%", maxHeight: "90vh", overflowY: "auto" }}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--space-2)" }}>
          <div>
            <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700 }}>Hóa đơn {invoice.roomNumber}</h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: 0 }}>
              Kỳ {invoice.billingPeriodStart} • {invoice.propertyName}
            </p>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {invoice.status !== "cancelled" && (
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: "4px 10px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 5 }}
                onClick={() => onOpenQr(invoice)}
              >
                <QrCode size={14} /> Mã VietQR
              </button>
            )}
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: "4px 10px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 5 }}
              onClick={() => onOpenPrint(invoice)}
              title="In phiếu thu / Lưu PDF (A4)"
            >
              <Printer size={14} /> In phiếu thu
            </button>
            <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
              <X size={14} />
            </button>
          </div>
        </div>

        <div style={{ marginBottom: "var(--space-2)" }}>
          <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 600, marginBottom: 8 }}>Chi tiết khoản thu</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mục</th>
                <th>SL</th>
                <th>Đơn giá</th>
                <th style={{ textAlign: "right" }}>Tiền</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.description}</td>
                  <td>{item.quantity}</td>
                  <td>{money.format(item.unitPriceSnapshot)}</td>
                  <td style={{ textAlign: "right", fontWeight: 600 }}>{money.format(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ textAlign: "right", marginTop: 8, fontWeight: 700, fontSize: "var(--text-base)", color: "var(--color-primary)" }}>
            Tổng: {money.format(invoice.totalAmount)}
          </div>
        </div>

        {invoice.payments.length > 0 && (
          <div>
            <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 600, marginBottom: 8 }}>Lịch sử thanh toán</h3>
            {invoice.payments.map((p) => (
              <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--color-border)", fontSize: "var(--text-xs)" }}>
                <span>
                  {p.method === "bank_transfer" ? "Chuyển khoản" : p.method === "cash" ? "Tiền mặt" : "Khác"}{" "}
                  {p.reference ? `(${p.reference})` : ""}
                </span>
                <span style={{ fontWeight: 600, color: "var(--color-success)" }}>+{money.format(p.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

interface CopyRowProps {
  label: string;
  value: string;
  copyKey: string;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  valueStyle?: React.CSSProperties;
}

function CopyablePaymentRow({ label, value, copyKey, copiedKey, onCopy, valueStyle }: CopyRowProps) {
  return (
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "8px 12px",
      background: "var(--color-surface)",
      borderRadius: 8,
      border: "1px solid var(--color-border)",
      marginBottom: 6,
    }}>
      <div>
        <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>{label}</div>
        <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, ...valueStyle }}>{value}</div>
      </div>
      <button
        type="button"
        className="btn-ghost"
        style={{ padding: "4px 8px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
        onClick={() => onCopy(value, copyKey)}
      >
        {copiedKey === copyKey ? (
          <>
            <Check size={12} weight="bold" style={{ color: "var(--color-success)" }} />
            <span style={{ color: "var(--color-success)" }}>Đã chép</span>
          </>
        ) : (
          <>
            <Copy size={12} /> Sao chép
          </>
        )}
      </button>
    </div>
  );
}

interface VietQrModalProps {
  invoice: InvoiceRow | InvoiceDetail;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  onClose: () => void;
  onNavigateProperties: () => void;
  onRecordPayment: (invoice: InvoiceRow | InvoiceDetail, remaining: number) => void;
}

export function VietQrModal({
  invoice,
  copiedKey,
  onCopy,
  onClose,
  onNavigateProperties,
  onRecordPayment,
}: VietQrModalProps) {
  const remaining = Math.max(0, invoice.totalAmount - (invoice.paidAmount || 0));
  const transferDesc = `TT P${invoice.roomNumber.replace(/\s+/g, "")} ${invoice.billingPeriodStart.replace(/-/g, "").slice(0, 6)}`;
  const hasBank = Boolean(invoice.bankCode && invoice.bankAccount);
  const bankInfo = hasBank ? getBankInfo(invoice.bankCode!) : null;
  const qrUrl = hasBank
    ? buildVietQrUrl({
        bankCode: invoice.bankCode!,
        bankAccount: invoice.bankAccount!,
        accountHolder: invoice.accountHolder,
        amount: remaining,
        description: transferDesc,
        template: "compact2",
      })
    : "";

  return (
    <motion.div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 110,
        padding: 16,
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="card"
        style={{ maxWidth: 500, width: "100%", maxHeight: "90vh", overflowY: "auto" }}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-2)" }}>
          <div>
            <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
              <QrCode size={22} style={{ color: "var(--color-primary)" }} />
              Mã VietQR Thanh Toán
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "4px 0 0" }}>
              Phòng {invoice.roomNumber} • {invoice.propertyName} • Kỳ {invoice.billingPeriodStart}
            </p>
          </div>
          <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
            <X size={14} />
          </button>
        </div>

        {!hasBank ? (
          <div style={{ textAlign: "center", padding: "var(--space-4) var(--space-2)" }}>
            <div style={{
              width: 52,
              height: 52,
              borderRadius: "50%",
              background: "rgba(234, 179, 8, 0.12)",
              color: "#eab308",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto var(--space-2)",
            }}>
              <Bank size={28} />
            </div>
            <h3 style={{ fontSize: "var(--text-base)", fontWeight: 600, marginBottom: 6 }}>
              Chưa thiết lập tài khoản ngân hàng
            </h3>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", maxWidth: 380, margin: "0 auto var(--space-3)", lineHeight: 1.5 }}>
              Nhà trọ <strong>{invoice.propertyName}</strong> chưa có thông tin STK ngân hàng nhận tiền. Vui lòng cài đặt tài khoản ngân hàng cho nhà trọ này để hệ thống tạo mã VietQR chuẩn NAPAS 247.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button type="button" className="btn-ghost" onClick={onClose}>Đóng</button>
              <button type="button" className="btn-primary" onClick={onNavigateProperties}>
                Cài đặt tài khoản ngân hàng
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              background: "#ffffff",
              padding: "16px",
              borderRadius: "12px",
              marginBottom: "var(--space-2)",
              boxShadow: "0 4px 18px rgba(0,0,0,0.12)",
            }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrUrl}
                alt={`VietQR ${invoice.propertyName} ${invoice.roomNumber}`}
                style={{ width: "100%", maxWidth: 280, height: "auto", aspectRatio: "1/1", objectFit: "contain", display: "block" }}
                loading="eager"
              />
              <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
                <a
                  href={qrUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={`vietqr-phong-${invoice.roomNumber}.png`}
                  className="btn-ghost"
                  style={{
                    padding: "4px 12px",
                    fontSize: "var(--text-xs)",
                    color: "#1e293b",
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                  }}
                >
                  <DownloadSimple size={13} /> Tải mã QR
                </a>
              </div>
            </div>

            <div style={{ marginBottom: "var(--space-3)" }}>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 12px",
                background: "var(--color-surface)",
                borderRadius: 8,
                border: "1px solid var(--color-border)",
                marginBottom: 6,
              }}>
                <div>
                  <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Ngân hàng</div>
                  <div style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>
                    {bankInfo ? `${bankInfo.shortName} (${bankInfo.code})` : invoice.bankCode}
                  </div>
                </div>
              </div>

              <CopyablePaymentRow
                label="Số tài khoản"
                value={invoice.bankAccount!}
                copyKey="account"
                copiedKey={copiedKey}
                onCopy={onCopy}
                valueStyle={{ fontSize: "var(--text-base)", fontWeight: 700, fontFamily: "var(--font-mono)", letterSpacing: "0.5px" }}
              />
              {invoice.accountHolder && (
                <CopyablePaymentRow
                  label="Chủ tài khoản"
                  value={invoice.accountHolder}
                  copyKey="holder"
                  copiedKey={copiedKey}
                  onCopy={onCopy}
                  valueStyle={{ textTransform: "uppercase" }}
                />
              )}
              <CopyablePaymentRow
                label={remaining < invoice.totalAmount ? "Số tiền còn nợ" : "Số tiền thanh toán"}
                value={money.format(remaining)}
                copyKey="amount"
                copiedKey={copiedKey}
                onCopy={(_text, k) => onCopy(String(remaining), k)}
                valueStyle={{ fontSize: "var(--text-base)", fontWeight: 700, color: "var(--color-primary)", fontFamily: "var(--font-mono)" }}
              />
              <CopyablePaymentRow
                label="Nội dung chuyển khoản"
                value={transferDesc}
                copyKey="desc"
                copiedKey={copiedKey}
                onCopy={onCopy}
                valueStyle={{ fontFamily: "var(--font-mono)", color: "var(--color-primary)" }}
              />
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button type="button" className="btn-ghost" onClick={onClose}>Đóng</button>
              {invoice.status !== "paid" && invoice.status !== "cancelled" && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ display: "flex", alignItems: "center", gap: 5 }}
                  onClick={() => onRecordPayment(invoice, remaining)}
                >
                  <CreditCard size={14} /> Ghi nhận thanh toán
                </button>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
