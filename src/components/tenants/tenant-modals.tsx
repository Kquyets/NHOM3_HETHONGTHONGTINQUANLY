"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { Trash, WarningCircle, X } from "@phosphor-icons/react";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type { TenantRow } from "../../modules/tenants/tenant.service";
import { formatPhoneNumber } from "../../utils/format";

export function TenantIdCardsModal({
  tenant,
  onClose,
}: {
  tenant: TenantRow;
  onClose: () => void;
}) {
  return (
    <div
      className="modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="modal-card"
        style={{
          backgroundColor: "var(--color-bg)",
          borderRadius: "var(--radius-lg)",
          padding: "var(--space-3)",
          maxWidth: 720,
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
          border: "1px solid var(--color-border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--space-3)", borderBottom: "1px solid var(--color-border)", paddingBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: "var(--text-md)", fontWeight: 700, margin: 0 }}>
              Ảnh CCCD — {tenant.fullName}
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
              {tenant.hometown ? `Thường trú: ${tenant.hometown}` : "Chưa có thông tin thường trú"}
            </p>
          </div>
          <button type="button" className="btn-ghost" style={{ padding: "4px 8px" }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="form-grid-2">
          <div>
            <div style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", marginBottom: 8 }}>
              Mặt trước CCCD:
            </div>
            {tenant.idCardFrontUrl ? (
              <Image
                unoptimized
                src={tenant.idCardFrontUrl}
                alt="CCCD mặt trước"
                width={400}
                height={200}
                style={{ width: "100%", height: 200, objectFit: "cover", borderRadius: 8, border: "1px solid var(--color-border)" }}
              />
            ) : (
              <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--color-bg-subtle)", borderRadius: 8, color: "var(--color-fg-3)", fontSize: "var(--text-xs)" }}>
                Chưa cập nhật mặt trước
              </div>
            )}
          </div>

          <div>
            <div style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", marginBottom: 8 }}>
              Mặt sau CCCD:
            </div>
            {tenant.idCardBackUrl ? (
              <Image
                unoptimized
                src={tenant.idCardBackUrl}
                alt="CCCD mặt sau"
                width={400}
                height={200}
                style={{ width: "100%", height: 200, objectFit: "cover", borderRadius: 8, border: "1px solid var(--color-border)" }}
              />
            ) : (
              <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--color-bg-subtle)", borderRadius: 8, color: "var(--color-fg-3)", fontSize: "var(--text-xs)" }}>
                Chưa cập nhật mặt sau
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
          <button type="button" className="btn-primary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export function TenantDeleteModal({
  tenant,
  activeContract,
  submittingDelete,
  onConfirm,
  onClose,
}: {
  tenant: TenantRow;
  activeContract?: ContractRow;
  submittingDelete: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
      onClick={() => !submittingDelete && onClose()}
    >
      <motion.div
        className="modal-card"
        style={{
          backgroundColor: "var(--color-bg)",
          borderRadius: "var(--radius-lg)",
          padding: "var(--space-3)",
          maxWidth: 440,
          width: "100%",
          boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
          border: "1px solid var(--color-border)",
        }}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", backgroundColor: "rgba(239, 68, 68, 0.15)", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <WarningCircle size={22} weight="bold" />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: 0 }}>
              Xác nhận xóa khách thuê?
            </h3>
            <p style={{ margin: "6px 0 0", fontSize: "var(--text-xs)", color: "var(--color-fg-2)", lineHeight: 1.5 }}>
              Bạn có chắc muốn xóa khách thuê <strong>{tenant.fullName}</strong>
              {tenant.phone ? ` (${formatPhoneNumber(tenant.phone)})` : ""}? Hồ sơ thông tin và ảnh CCCD sẽ bị gỡ khỏi hệ thống.
            </p>
            {activeContract && (
              <div style={{ marginTop: 10, padding: "8px 10px", borderRadius: "var(--radius-sm)", backgroundColor: "rgba(245, 158, 11, 0.12)", border: "1px solid rgba(245, 158, 11, 0.3)", color: "#d97706", fontSize: "11px", lineHeight: 1.4 }}>
                Lưu ý: Khách này đang có hợp đồng hoạt động tại <strong>Phòng {activeContract.roomNumber} - {activeContract.propertyName}</strong>.
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
          <button type="button" className="btn-ghost" disabled={submittingDelete} onClick={onClose}>
            Hủy bỏ
          </button>
          <button
            type="button"
            className="btn-danger"
            style={{
              backgroundColor: "#ef4444",
              color: "#fff",
              border: "none",
              padding: "8px 16px",
              borderRadius: "var(--radius-md)",
              fontSize: "var(--text-xs)",
              fontWeight: 600,
              cursor: submittingDelete ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
            disabled={submittingDelete}
            onClick={onConfirm}
          >
            <Trash size={13} weight="bold" />
            {submittingDelete ? "Đang xóa..." : "Xóa khách thuê"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
