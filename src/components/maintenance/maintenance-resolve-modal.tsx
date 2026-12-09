"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Check, X } from "@phosphor-icons/react";
import type { MaintenanceRow } from "../../modules/maintenance/maintenance.service";

type ResolveOptions = {
  notes?: string;
  cost?: number;
  payer?: string;
  contractorName?: string;
  contractorPhone?: string;
};

type MaintenanceResolveModalProps = {
  request: MaintenanceRow;
  onClose: () => void;
  onConfirm: (requestId: string, options: ResolveOptions) => Promise<void>;
};

export function MaintenanceResolveModal({
  request,
  onClose,
  onConfirm,
}: MaintenanceResolveModalProps) {
  const [resNotes, setResNotes] = useState("");
  const [resCost, setResCost] = useState("");
  const [resPayer, setResPayer] = useState("owner");
  const [resContractorName, setResContractorName] = useState("");
  const [resContractorPhone, setResContractorPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <motion.div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(6px)",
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
        style={{
          width: "100%",
          maxWidth: 500,
          backgroundColor: "var(--color-bg-panel, #ffffff)",
          borderRadius: 16,
          boxShadow: "0 24px 48px rgba(0,0,0,0.18)",
          border: "1px solid var(--color-border)",
          overflow: "hidden",
        }}
        initial={{ scale: 0.95, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: "18px 22px 16px",
            borderBottom: "1px solid var(--color-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "rgba(16, 185, 129, 0.12)",
                color: "#10b981",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Check size={20} weight="bold" />
            </div>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0, lineHeight: 1.3 }}>
                Xác nhận hoàn thành xử lý sự cố
              </h2>
              <p style={{ fontSize: 12, color: "var(--color-fg-3)", margin: 0, marginTop: 2 }}>
                {request.title} · Phòng {request.roomNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--color-fg-3)",
              padding: 4,
              display: "flex",
              borderRadius: 6,
            }}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="res-note" style={{ fontWeight: 600, fontSize: 13 }}>
              Ghi chú giải quyết
              <span style={{ fontWeight: 400, color: "var(--color-fg-3)", marginLeft: 4 }}>
                (sẽ hiển thị cho khách thuê)
              </span>
            </label>
            <textarea
              id="res-note"
              className="form-control"
              rows={3}
              style={{ marginTop: 6, resize: "vertical" }}
              placeholder="VD: Đã thay phao bồn nước mới, đã kiểm tra hoạt động ổn định..."
              value={resNotes}
              onChange={(e) => setResNotes(e.target.value)}
              autoFocus
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="res-cost" style={{ fontWeight: 600, fontSize: 13 }}>
                Chi phí sửa chữa (VNĐ)
              </label>
              <input
                id="res-cost"
                type="number"
                min="0"
                step="10000"
                className="form-control"
                style={{ marginTop: 6 }}
                placeholder="VD: 250.000đ"
                value={resCost}
                onChange={(e) => setResCost(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="res-payer" style={{ fontWeight: 600, fontSize: 13 }}>
                Bên chi trả chi phí
              </label>
              <select
                id="res-payer"
                className="form-control"
                style={{ marginTop: 6 }}
                value={resPayer}
                onChange={(e) => setResPayer(e.target.value)}
              >
                <option value="owner">Chủ trọ chịu (Vận hành)</option>
                <option value="tenant">Khách thuê tự chịu</option>
                <option value="deposit_deduction">Khấu trừ tiền cọc</option>
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="res-cname" style={{ fontWeight: 600, fontSize: 13 }}>
                Tên thợ / Nhà thầu
              </label>
              <input
                id="res-cname"
                type="text"
                className="form-control"
                style={{ marginTop: 6 }}
                placeholder="VD: Thợ điện Hùng"
                value={resContractorName}
                onChange={(e) => setResContractorName(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="res-cphone" style={{ fontWeight: 600, fontSize: 13 }}>
                Số điện thoại thợ
              </label>
              <input
                id="res-cphone"
                type="tel"
                className="form-control"
                style={{ marginTop: 6 }}
                placeholder="VD: 0912.345.678"
                value={resContractorPhone}
                onChange={(e) => setResContractorPhone(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            padding: "14px 22px",
            borderTop: "1px solid var(--color-border)",
            display: "flex",
            gap: 10,
            justifyContent: "flex-end",
            background: "var(--color-bg-subtle, rgba(0,0,0,0.02))",
          }}
        >
          <button type="button" className="btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{ display: "flex", alignItems: "center", gap: 6 }}
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              await onConfirm(request.id, {
                notes: resNotes,
                cost: resCost ? Number(resCost) : undefined,
                payer: resPayer,
                contractorName: resContractorName,
                contractorPhone: resContractorPhone,
              });
              setSubmitting(false);
            }}
          >
            {submitting ? (
              "Đang lưu..."
            ) : (
              <>
                <Check size={15} weight="bold" />
                Xác nhận đã sửa xong
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
