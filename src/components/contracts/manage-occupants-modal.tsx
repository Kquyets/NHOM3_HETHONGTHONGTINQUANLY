"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { UserMinus, UserPlus, X } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type { TenantRow } from "../../modules/tenants/tenant.service";
import { formatPhoneNumber } from "../../utils/format";
import { ConfirmDialog } from "../ui/confirm-dialog";

export function ManageOccupantsModal({
  contract,
  allTenants,
  onClose,
  onRefresh,
}: {
  contract: ContractRow;
  allTenants: TenantRow[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
}) {
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [submittingRemoveId, setSubmittingRemoveId] = useState<string | null>(null);
  const [occError, setOccError] = useState<string | null>(null);
  const [confirmRemoveTenant, setConfirmRemoveTenant] = useState<{ id: string; name: string } | null>(null);

  const assignedTenantIds = contract.tenants?.map((t) => t.id) || [];
  const availableTenants = allTenants.filter((t) => !assignedTenantIds.includes(t.id));

  const handleAddTenant = async () => {
    if (!selectedTenantId) return;
    try {
      setSubmittingAdd(true);
      setOccError(null);
      await apiClient(`/api/contracts/${contract.id}/tenants`, {
        method: "POST",
        body: JSON.stringify({ tenantId: selectedTenantId }),
      });
      setSelectedTenantId("");
      await onRefresh();
    } catch (err) {
      setOccError(err instanceof Error ? err.message : "Thêm người thuê thất bại.");
    } finally {
      setSubmittingAdd(false);
    }
  };

  const executeRemoveTenant = async () => {
    if (!confirmRemoveTenant) return;
    const { id: tenantId } = confirmRemoveTenant;
    try {
      setSubmittingRemoveId(tenantId);
      setOccError(null);
      await apiClient(`/api/contracts/${contract.id}/tenants?tenantId=${tenantId}`, {
        method: "DELETE",
      });
      setConfirmRemoveTenant(null);
      await onRefresh();
    } catch (err) {
      setOccError(err instanceof Error ? err.message : "Xóa người thuê thất bại.");
      setConfirmRemoveTenant(null);
    } finally {
      setSubmittingRemoveId(null);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.7)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <motion.div
        className="card"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        style={{ width: "100%", maxWidth: 540, padding: 24 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: 0 }}>
              Quản lý người ở — Phòng {contract.roomNumber}
            </h3>
            <p className="text-muted" style={{ fontSize: 12, margin: "2px 0 0" }}>
              {contract.propertyName} • Hợp đồng {contract.id.slice(0, 8).toUpperCase()}
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {occError && (
          <div className="alert-error" role="alert" style={{ marginBottom: 12 }}>
            {occError}
          </div>
        )}

        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--color-fg-3)", textTransform: "uppercase", marginBottom: 8 }}>
            Danh sách người đang thuê ({contract.tenants?.length || 0})
          </div>

          {contract.tenants && contract.tenants.length > 0 ? (
            <div style={{ display: "grid", gap: 8 }}>
              {contract.tenants.map((t, idx) => (
                <div
                  key={t.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    background: "var(--color-surface-2)",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {t.fullName} {idx === 0 && <span className="badge ready" style={{ fontSize: 10, marginLeft: 6 }}>Người đứng tên chính</span>}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--color-fg-3)" }}>
                      {formatPhoneNumber(t.phone)} {t.citizenId && `• CCCD: ${t.citizenId}`}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ color: "var(--color-danger, #ef4444)", padding: "4px 8px", fontSize: 12 }}
                    onClick={() => setConfirmRemoveTenant({ id: t.id, name: t.fullName })}
                    disabled={submittingRemoveId === t.id}
                  >
                    <UserMinus size={14} /> Xóa
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12.5, color: "var(--color-fg-3)", fontStyle: "italic", padding: "8px 0" }}>
              Hợp đồng này chưa có khách thuê nào được gán.
            </div>
          )}
        </div>

        <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--color-fg-3)", textTransform: "uppercase", marginBottom: 8 }}>
            Thêm người thuê vào phòng
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <select className="form-control" value={selectedTenantId} onChange={(e) => setSelectedTenantId(e.target.value)} style={{ flex: 1 }}>
              <option value="">-- Chọn khách thuê từ danh bạ --</option>
              {availableTenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName} ({formatPhoneNumber(t.phone)})
                </option>
              ))}
            </select>
            <button type="button" className="btn-primary" onClick={handleAddTenant} disabled={submittingAdd || !selectedTenantId} style={{ whiteSpace: "nowrap" }}>
              <UserPlus size={15} /> Thêm vào phòng
            </button>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Xong
          </button>
        </div>
      </motion.div>
      <ConfirmDialog
        open={Boolean(confirmRemoveTenant)}
        title="Xóa khách thuê khỏi hợp đồng"
        message={`Xác nhận xóa khách thuê "${confirmRemoveTenant?.name ?? ""}" khỏi hợp đồng phòng này?`}
        confirmLabel="Xóa khỏi phòng"
        loading={Boolean(submittingRemoveId)}
        onConfirm={() => void executeRemoveTenant()}
        onCancel={() => setConfirmRemoveTenant(null)}
      />
    </div>
  );
}
