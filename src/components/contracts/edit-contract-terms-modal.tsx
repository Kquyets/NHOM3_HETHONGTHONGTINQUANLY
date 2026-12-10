"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { PencilSimple, Warning, X } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { ContractRow } from "../../modules/contracts/contract.service";

interface EditContractTermsModalProps {
  contract: ContractRow;
  onClose: () => void;
  onUpdated: () => Promise<void>;
}

export function EditContractTermsModal({
  contract,
  onClose,
  onUpdated,
}: EditContractTermsModalProps) {
  const [monthlyRent, setMonthlyRent] = useState(String(contract.monthlyRentSnapshot));
  const [deposit, setDeposit] = useState(String(contract.depositSnapshot));
  const [paymentCycle, setPaymentCycle] = useState(String(contract.paymentCycleMonths || 1));
  const [endDate, setEndDate] = useState(contract.endDate || "");
  const [handoverInventory, setHandoverInventory] = useState(contract.handoverInventory || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      await apiClient(`/api/contracts/${contract.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "update-terms",
          monthlyRentSnapshot: Math.round(Number(monthlyRent)),
          depositSnapshot: Math.round(Number(deposit)),
          paymentCycleMonths: Math.max(1, Math.round(Number(paymentCycle))),
          endDate: endDate.trim() || null,
          handoverInventory: handoverInventory.trim() || null,
        }),
      });
      await onUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cập nhật điều khoản thất bại.");
    } finally {
      setSaving(false);
    }
  };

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
        zIndex: 120,
        padding: 12,
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        className="card"
        style={{ maxWidth: 520, width: "100%", maxHeight: "90vh", overflowY: "auto", padding: "20px 22px" }}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <PencilSimple size={20} style={{ color: "var(--color-primary)" }} />
              Sửa điều khoản — Phòng {contract.roomNumber}
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "4px 0 0" }}>
              {contract.propertyName} • Phiên bản v{contract.version ?? 1}
            </p>
          </div>
          <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
            <X size={15} />
          </button>
        </div>

        {contract.lastSignedAt && (
          <div style={{
            padding: "8px 12px",
            borderRadius: 8,
            background: "rgba(245,158,11,0.12)",
            border: "1px solid rgba(245,158,11,0.35)",
            color: "#b45309",
            fontSize: "var(--text-xs)",
            marginBottom: 12,
            display: "flex",
            gap: 6,
            alignItems: "flex-start",
          }}>
            <Warning size={16} weight="fill" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Hợp đồng này đã được ký điện tử. Nếu chỉnh sửa điều khoản, mã băm SHA-256 sẽ báo sai lệch và yêu cầu hai bên ký lại phiên bản mới.
            </span>
          </div>
        )}

        {error && <div className="alert-error" role="alert" style={{ marginBottom: 10, fontSize: "var(--text-xs)" }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div>
              <label className="field-label" htmlFor="edit-rent">Tiền thuê / tháng (VND) *</label>
              <input id="edit-rent" type="number" min={0} required className="input-field" value={monthlyRent} onChange={(e) => setMonthlyRent(e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="edit-dep">Tiền đặt cọc (VND) *</label>
              <input id="edit-dep" type="number" min={0} required className="input-field" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div>
              <label className="field-label" htmlFor="edit-cycle">Chu kỳ đóng (tháng)</label>
              <input id="edit-cycle" type="number" min={1} max={24} className="input-field" value={paymentCycle} onChange={(e) => setPaymentCycle(e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="edit-end">Ngày kết thúc</label>
              <input id="edit-end" type="date" className="input-field" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="edit-inv">Tài sản bàn giao</label>
            <textarea id="edit-inv" rows={3} className="input-field" value={handoverInventory} onChange={(e) => setHandoverInventory(e.target.value)} />
          </div>

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 6 }}>
            <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Hủy</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
