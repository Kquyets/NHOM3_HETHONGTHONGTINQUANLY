"use client";

import type { ChangeEvent, FormEvent } from "react";
import { motion } from "motion/react";
import {
  Check,
  CheckCircle,
  Copy,
  DownloadSimple,
  QrCode,
  Trash,
  UploadSimple,
  WarningCircle,
  Wrench,
  X,
} from "@phosphor-icons/react";
import { money } from "../../utils/format";
import { buildVietQrUrl, formatBankDisplayName } from "../../utils/vietqr";
import type { InvoiceDetail } from "../../modules/invoices/invoice.service";
import type {
  MaintenanceCategory,
  MaintenancePriority,
} from "../../modules/maintenance/maintenance.service";

interface TenantVietQrModalProps {
  invoice: InvoiceDetail;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  paymentError: string | null;
  notifyingPayment: boolean;
  onNotifyPayment: (invoiceId: string) => void;
  onClose: () => void;
}

export function TenantVietQrModal({
  invoice,
  copiedKey,
  onCopy,
  paymentError,
  notifyingPayment,
  onNotifyPayment,
  onClose,
}: TenantVietQrModalProps) {
  const remaining = Math.max(0, invoice.totalAmount - (invoice.paidAmount || 0));
  const transferDesc = `TT P${invoice.roomNumber.replace(/\s+/g, "")} ${invoice.billingPeriodStart.replace(/-/g, "").slice(0, 6)}`;
  const qrUrl = invoice.bankCode && invoice.bankAccount
    ? buildVietQrUrl({
        bankCode: invoice.bankCode,
        bankAccount: invoice.bankAccount,
        accountHolder: invoice.accountHolder,
        amount: remaining,
        description: transferDesc,
        template: "compact2",
      })
    : null;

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
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <motion.div
        className="card"
        style={{ maxWidth: 480, width: "100%", maxHeight: "90vh", overflowY: "auto", padding: "22px 26px", boxSizing: "border-box" }}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-2)" }}>
          <div>
            <h2 id="qr-modal-title" style={{ fontSize: "var(--text-lg)", fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
              <QrCode size={22} style={{ color: "var(--color-primary)" }} />
              Quét mã VietQR thanh toán
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "4px 0 0" }}>
              Phòng {invoice.roomNumber} • Kỳ {invoice.billingPeriodStart}
            </p>
          </div>
          <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
            <X size={14} />
          </button>
        </div>

        {remaining <= 0 || invoice.status === "paid" ? (
          <div>
            <div style={{ textAlign: "center", padding: "24px 16px", background: "rgba(16, 185, 129, 0.08)", borderRadius: 12, border: "1px solid rgba(16, 185, 129, 0.25)", margin: "16px 0" }}>
              <div style={{ color: "#16a34a", marginBottom: 8, display: "flex", justifyContent: "center" }}>
                <CheckCircle size={48} weight="fill" />
              </div>
              <h3 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: "0 0 6px", color: "#16a34a" }}>
                Hóa đơn đã được thanh toán đủ
              </h3>
              <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: 0 }}>
                Không còn số dư cần thanh toán cho kỳ này ({money.format(invoice.totalAmount)}).
              </p>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
              <button type="button" className="btn-secondary" onClick={onClose}>Đóng</button>
            </div>
          </div>
        ) : !qrUrl ? (
          <div style={{ textAlign: "center", padding: "20px 10px" }}>
            <p className="text-muted">Chủ nhà chưa cài đặt STK ngân hàng cho nhà trọ này.</p>
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "#ffffff", padding: "16px", borderRadius: "12px", marginBottom: "var(--space-2)", boxShadow: "0 4px 18px rgba(0,0,0,0.12)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrUrl} alt="VietQR thanh toán" style={{ width: "100%", maxWidth: 260, height: "auto", aspectRatio: "1/1", objectFit: "contain", display: "block" }} />
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <a href={qrUrl} target="_blank" rel="noopener noreferrer" download={`vietqr-${invoice.roomNumber}.png`} className="btn-ghost" style={{ padding: "4px 12px", fontSize: "var(--text-xs)", color: "#1e293b", border: "1px solid #cbd5e1", background: "#f8fafc" }}>
                  <DownloadSimple size={13} /> Tải mã QR
                </a>
              </div>
            </div>

            <div style={{ marginBottom: "var(--space-3)", display: "grid", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "var(--color-surface)", borderRadius: 8, border: "1px solid var(--color-border)" }}>
                <div>
                  <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Ngân hàng</div>
                  <div style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>{formatBankDisplayName(invoice.bankCode!)}</div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "var(--color-surface)", borderRadius: 8, border: "1px solid var(--color-border)" }}>
                <div>
                  <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Số tài khoản</div>
                  <div style={{ fontSize: "var(--text-base)", fontWeight: 700, fontFamily: "var(--font-mono)" }}>{invoice.bankAccount}</div>
                </div>
                <button type="button" className="btn-ghost" style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }} onClick={() => onCopy(invoice.bankAccount!, "acc")}>
                  {copiedKey === "acc" ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                </button>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "var(--color-surface)", borderRadius: 8, border: "1px solid var(--color-border)" }}>
                <div>
                  <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Số tiền chuyển khoản</div>
                  <div style={{ fontSize: "var(--text-base)", fontWeight: 800, color: "var(--color-primary)", fontFamily: "var(--font-mono)" }}>{money.format(remaining)}</div>
                </div>
                <button type="button" className="btn-ghost" style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }} onClick={() => onCopy(String(remaining), "amt")}>
                  {copiedKey === "amt" ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                </button>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "var(--color-surface)", borderRadius: 8, border: "1px solid var(--color-border)" }}>
                <div>
                  <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Nội dung chuyển khoản</div>
                  <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, fontFamily: "var(--font-mono)", color: "var(--color-primary)" }}>{transferDesc}</div>
                </div>
                <button type="button" className="btn-ghost" style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }} onClick={() => onCopy(transferDesc, "desc")}>
                  {copiedKey === "desc" ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            {paymentError && (
              <div style={{ marginBottom: 12, padding: "8px 12px", background: "rgba(239, 68, 68, 0.1)", border: "1px solid #ef4444", borderRadius: 8, color: "#dc2626", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 6 }}>
                <WarningCircle size={14} weight="bold" /> <span>{paymentError}</span>
              </div>
            )}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button type="button" className="btn-ghost" onClick={onClose}>Đóng</button>
              <button type="button" className="btn-primary" disabled={notifyingPayment} onClick={() => onNotifyPayment(invoice.id)}>
                {notifyingPayment ? "Đang gửi tín hiệu..." : "Báo cho chủ nhà: Tôi đã chuyển khoản xong"}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

interface TenantMaintenanceModalProps {
  roomNumber?: string;
  mntError: string | null;
  submitting: boolean;
  mTitle: string;
  setMTitle: (val: string) => void;
  mCategory: MaintenanceCategory;
  setMCategory: (val: MaintenanceCategory) => void;
  mPriority: MaintenancePriority;
  setMPriority: (val: MaintenancePriority) => void;
  mDescription: string;
  setMDescription: (val: string) => void;
  mPhotoUrl: string;
  setMPhotoUrl: (val: string) => void;
  onImageUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function TenantMaintenanceModal({
  roomNumber,
  mntError,
  submitting,
  mTitle,
  setMTitle,
  mCategory,
  setMCategory,
  mPriority,
  setMPriority,
  mDescription,
  setMDescription,
  mPhotoUrl,
  setMPhotoUrl,
  onImageUpload,
  onSubmit,
  onClose,
}: TenantMaintenanceModalProps) {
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
      role="dialog"
      aria-modal="true"
      aria-labelledby="maintenance-modal-title"
    >
      <motion.div
        className="card"
        style={{ maxWidth: 480, width: "100%", maxHeight: "90vh", overflowY: "auto", padding: "22px 26px", boxSizing: "border-box" }}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-2)" }}>
          <div>
            <h2 id="maintenance-modal-title" style={{ fontSize: "var(--text-lg)", fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
              <Wrench size={22} style={{ color: "var(--color-primary)" }} />
              Báo sự cố phòng {roomNumber}
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "4px 0 0" }}>
              Chủ nhà sẽ nhận được thông báo và xử lý trong thời gian sớm nhất.
            </p>
          </div>
          <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
            <X size={14} />
          </button>
        </div>

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
          {mntError && (
            <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid #ef4444", color: "#dc2626", padding: "8px 12px", borderRadius: "var(--radius-md)", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 6 }}>
              <WarningCircle size={14} weight="bold" /> <span>{mntError}</span>
            </div>
          )}
          <div>
            <label className="field-label" htmlFor="mTitle">Tiêu đề sự cố *</label>
            <input id="mTitle" type="text" required disabled={submitting} className="input-field" placeholder="VD: Hỏng vòi sen, Nghẹt bồn rửa, Mất điện..." value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
            <div>
              <label className="field-label" htmlFor="mCategory">Danh mục</label>
              <select id="mCategory" disabled={submitting} className="input-field" value={mCategory} onChange={(e) => setMCategory(e.target.value as MaintenanceCategory)}>
                <option value="plumbing">Cấp thoát nước</option>
                <option value="electrical">Điện sinh hoạt</option>
                <option value="appliance">Thiết bị / Đồ dùng</option>
                <option value="internet">Mạng / Internet</option>
                <option value="structural">Cơ sở vật chất</option>
                <option value="other">Khác</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="mPriority">Mức độ khẩn</label>
              <select id="mPriority" disabled={submitting} className="input-field" value={mPriority} onChange={(e) => setMPriority(e.target.value as MaintenancePriority)}>
                <option value="low">Thấp</option>
                <option value="medium">Bình thường</option>
                <option value="high">Cao</option>
                <option value="urgent">Khẩn cấp</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="mDescription">Mô tả chi tiết</label>
            <textarea id="mDescription" rows={3} disabled={submitting} className="input-field" placeholder="Mô tả cụ thể vị trí và tình trạng hỏng để thợ mang đúng đồ sửa..." value={mDescription} onChange={(e) => setMDescription(e.target.value)} />
          </div>

          <div>
            <label className="field-label" style={{ display: "block", marginBottom: 4 }}>Ảnh chụp sự cố hỏng hóc (nếu có)</label>
            {mPhotoUrl ? (
              <div style={{ position: "relative", borderRadius: 8, overflow: "hidden", border: "1px solid var(--color-border)", maxWidth: 220, marginBottom: 8 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mPhotoUrl} alt="Ảnh chụp sự cố" style={{ width: "100%", height: 130, objectFit: "cover", display: "block" }} />
                <button type="button" className="btn-ghost" onClick={() => setMPhotoUrl("")} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.65)", color: "#fff", padding: "3px 8px", borderRadius: 4, fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                  <Trash size={12} /> Xóa ảnh
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
                <label className="btn-secondary" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-xs)", cursor: "pointer" }}>
                  <UploadSimple size={14} /> Tải ảnh từ thiết bị
                  <input type="file" accept="image/*" style={{ display: "none" }} disabled={submitting} onChange={onImageUpload} />
                </label>
                <span className="text-muted" style={{ fontSize: "11px" }}>hoặc nhập URL bên dưới</span>
              </div>
            )}
            <input id="mPhotoUrl" type="url" disabled={submitting} className="input-field" placeholder="VD: https://... hoặc liên kết ảnh trực tiếp" value={mPhotoUrl} onChange={(e) => setMPhotoUrl(e.target.value)} />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
            <button type="button" className="btn-secondary" disabled={submitting} onClick={onClose}>Hủy bỏ</button>
            <button type="submit" className="btn-primary" disabled={submitting || !mTitle.trim()}>
              {submitting ? "Đang gửi..." : "Gửi yêu cầu"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
