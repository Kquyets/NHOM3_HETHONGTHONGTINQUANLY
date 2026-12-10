"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Buildings,
  Check,
  Door,
  DownloadSimple,
  Image as ImageIcon,
  MagnifyingGlass,
  MapPin,
  PencilSimple,
  Phone,
  Trash,
  UserPlus,
  Users,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { AppHeader } from "../../components/layout/app-header";
import {
  TenantForm,
  TenantFormPanel,
  type TenantFormData,
} from "../../components/tenants/tenant-form";
import {
  TenantDeleteModal,
  TenantIdCardsModal,
} from "../../components/tenants/tenant-modals";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type { TenantRow } from "../../modules/tenants/tenant.service";
import { exportTableToCsv } from "../../utils/export-csv";
import { formatPhoneNumber } from "../../utils/format";

export default function TenantsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [propertyFilter, setPropertyFilter] = useState<string>("all");
  const [occupancyFilter, setOccupancyFilter] = useState<"all" | "active" | "unassigned">("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [showAdd, setShowAdd] = useState(false);
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [editingTenant, setEditingTenant] = useState<TenantRow | null>(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [viewingIdCardsTenant, setViewingIdCardsTenant] = useState<TenantRow | null>(null);
  const [deletingTenant, setDeletingTenant] = useState<TenantRow | null>(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadTenants = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [res, contractRes] = await Promise.all([
        apiClient<{ tenants: TenantRow[] }>("/api/tenants"),
        apiClient<{ contracts: ContractRow[] }>("/api/contracts").catch(() => ({ contracts: [] })),
      ]);
      setTenants(res.tenants);
      setContracts(contractRes.contracts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải danh sách khách thuê.");
    } finally {
      setLoading(false);
    }
  }, []);

  const getTenantContract = useCallback(
    (tenant: TenantRow) =>
      contracts.find(
        (c) =>
          c.status === "active" &&
          c.tenants.some(
            (t) =>
              t.id === tenant.id ||
              (Boolean(t.phone) && Boolean(tenant.phone) && t.phone === tenant.phone),
          ),
      ),
    [contracts],
  );

  const uniqueProperties = useMemo(
    () => Array.from(new Set(contracts.filter((c) => Boolean(c.propertyName)).map((c) => c.propertyName))),
    [contracts],
  );

  const activeTenantsCount = useMemo(
    () => tenants.filter((t) => Boolean(getTenantContract(t))).length,
    [tenants, getTenantContract],
  );
  const unassignedTenantsCount = tenants.length - activeTenantsCount;

  const filtered = useMemo(
    () =>
      tenants.filter((t) => {
        const q = search.toLowerCase();
        const matchesSearch =
          t.fullName.toLowerCase().includes(q) ||
          (t.phone ?? "").includes(search) ||
          (t.nationalId ?? "").includes(search) ||
          (t.hometown ?? "").toLowerCase().includes(q) ||
          (t.vehicleNumber ?? "").toLowerCase().includes(q);
        if (!matchesSearch) return false;

        const contract = getTenantContract(t);
        if (propertyFilter !== "all" && contract?.propertyName !== propertyFilter) return false;
        if (occupancyFilter === "active" && !contract) return false;
        if (occupancyFilter === "unassigned" && contract) return false;
        return true;
      }),
    [tenants, search, propertyFilter, occupancyFilter, getTenantContract],
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role === "tenant") {
      router.replace("/");
      return;
    }
    void loadTenants();
  }, [user, authLoading, router, loadTenants]);

  const toTenantPayload = (data: TenantFormData) => ({
    fullName: data.fullName.trim(),
    phone: data.phone.trim() || null,
    nationalId: data.nationalId.trim() || null,
    birthDate: data.birthDate || null,
    hometown: data.hometown.trim() || null,
    vehicleNumber: data.vehicleNumber.trim() || null,
    emergencyContactName: data.emergencyContactName.trim() || null,
    emergencyContactPhone: data.emergencyContactPhone.trim() || null,
    idCardFrontUrl: data.idCardFrontUrl.trim() || null,
    idCardBackUrl: data.idCardBackUrl.trim() || null,
  });

  const handleCreate = async (data: TenantFormData) => {
    try {
      setSubmittingAdd(true);
      await apiClient("/api/tenants", { method: "POST", body: JSON.stringify(toTenantPayload(data)) });
      setShowAdd(false);
      await loadTenants();
      showToast("success", "Đã thêm khách thuê mới thành công!");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Tạo khách thuê thất bại.");
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleUpdate = async (data: TenantFormData) => {
    if (!editingTenant) return;
    try {
      setSubmittingEdit(true);
      await apiClient(`/api/tenants/${editingTenant.id}`, {
        method: "PATCH",
        body: JSON.stringify(toTenantPayload(data)),
      });
      setEditingTenant(null);
      await loadTenants();
      showToast("success", "Đã cập nhật thông tin khách thuê!");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Cập nhật khách thuê thất bại.");
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTenant) return;
    try {
      setSubmittingDelete(true);
      await apiClient(`/api/tenants/${deletingTenant.id}`, { method: "DELETE" });
      setDeletingTenant(null);
      await loadTenants();
      showToast("success", "Đã xóa khách thuê thành công!");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Không thể xóa khách thuê.");
    } finally {
      setSubmittingDelete(false);
    }
  };

  if (authLoading || (!user && loading)) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="main-container">
          <div className="loading-indicator">
            <span className="spinner" role="status" aria-label="Đang tải" />
            Đang xác thực thông tin...
          </div>
        </main>
      </div>
    );
  }

  const formatDate = (d: string | null) => {
    if (!d) return "—";
    const [y, m, day] = d.split("-");
    return `${day}/${m}/${y}`;
  };

  const exportTenantsCSV = () => {
    if (tenants.length === 0) return;
    exportTableToCsv(
      `Danh_sach_khach_thue_${new Date().toISOString().slice(0, 10)}`,
      ["Mã Khách Thuê", "Họ và Tên", "Số điện thoại", "Nhà trọ", "Số phòng", "Trạng thái thuê", "Ngày sinh", "Thường trú (Khai báo tạm trú)", "Biển số phương tiện", "Người thân khẩn cấp", "SĐT khẩn cấp", "Ngày tạo hồ sơ"],
      filtered.map((t) => {
        const contract = getTenantContract(t);
        return [
          t.id,
          t.fullName,
          t.phone || "",
          contract?.propertyName || "—",
          contract ? `Phòng ${contract.roomNumber}` : "—",
          contract ? "Đang thuê" : "Chưa gán",
          formatDate(t.birthDate),
          t.hometown || "",
          t.vehicleNumber || "",
          t.emergencyContactName || "",
          t.emergencyContactPhone || "",
          t.createdAt ? new Date(t.createdAt).toLocaleDateString("vi-VN") : "",
        ];
      }),
    );
  };

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="main-container">
        <motion.div className="page-title-row" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <div>
            <h1 className="page-title">Khách thuê</h1>
            <p className="page-desc">Quản lý hồ sơ khách thuê và thông tin liên hệ.</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button type="button" className="btn-secondary" onClick={exportTenantsCSV} disabled={tenants.length === 0}>
              <DownloadSimple size={14} /> Xuất CSV
            </button>
            <button
              type="button"
              className={showAdd ? "btn-secondary" : "btn-primary"}
              onClick={() => {
                setShowAdd(!showAdd);
                setEditingTenant(null);
              }}
            >
              {showAdd ? <X size={14} /> : <UserPlus size={14} weight="bold" />}
              {showAdd ? "Đóng" : "Thêm khách thuê"}
            </button>
          </div>
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div className="alert-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ marginBottom: "var(--space-2)" }}>
              {error}
            </motion.div>
          )}
          {showAdd && (
            <TenantFormPanel title="Thêm khách thuê mới" onClose={() => setShowAdd(false)}>
              <TenantForm submitting={submittingAdd} onSubmit={handleCreate} onCancel={() => setShowAdd(false)} submitLabel="Lưu khách thuê" />
            </TenantFormPanel>
          )}
          {editingTenant && (
            <TenantFormPanel title={`Chỉnh sửa — ${editingTenant.fullName}`} onClose={() => setEditingTenant(null)}>
              <TenantForm initial={editingTenant} submitting={submittingEdit} onSubmit={handleUpdate} onCancel={() => setEditingTenant(null)} submitLabel="Lưu thay đổi" />
            </TenantFormPanel>
          )}
        </AnimatePresence>

        {tenants.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", backgroundColor: "var(--color-bg-panel, #ffffff)", padding: "12px 16px", borderRadius: "var(--radius-lg, 12px)", border: "1px solid var(--color-border)", marginBottom: "var(--space-2)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
                  <MagnifyingGlass size={14} />
                </span>
                <input type="search" className="form-control" style={{ paddingLeft: 30, width: 230, height: 34, fontSize: "var(--text-xs)" }} placeholder="Tìm tên, SĐT, quê quán..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Tìm kiếm khách thuê" />
              </div>

              {uniqueProperties.length > 0 && (
                <select className="form-control" style={{ height: 34, fontSize: "var(--text-xs)", minWidth: 160 }} value={propertyFilter} onChange={(e) => setPropertyFilter(e.target.value)}>
                  <option value="all">Tất cả nhà trọ</option>
                  {uniqueProperties.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              )}

              <div style={{ display: "inline-flex", padding: 2, backgroundColor: "var(--color-bg-subtle)", borderRadius: 6, border: "1px solid var(--color-border)" }}>
                {[
                  { key: "all", label: `Tất cả (${tenants.length})` },
                  { key: "active", label: `Đang ở (${activeTenantsCount})` },
                  { key: "unassigned", label: `Chưa gán (${unassignedTenantsCount})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setOccupancyFilter(tab.key as "all" | "active" | "unassigned")}
                    style={{
                      padding: "3px 10px",
                      borderRadius: 4,
                      fontSize: "11px",
                      border: "none",
                      backgroundColor: occupancyFilter === tab.key ? "var(--color-primary)" : "transparent",
                      color: occupancyFilter === tab.key ? "#fff" : "var(--color-fg-2)",
                      fontWeight: occupancyFilter === tab.key ? 600 : 400,
                      cursor: "pointer",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
              Hiển thị: <strong>{filtered.length}</strong> khách
            </div>
          </div>
        )}

        {loading ? (
          <div className="card" style={{ padding: "var(--space-3)" }}><div className="skeleton" style={{ height: 48 }} /></div>
        ) : tenants.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon"><Users size={28} /></div>
              <p className="text-muted" style={{ margin: 0 }}>Chưa có khách thuê nào. Hãy thêm khách thuê để quản lý hợp đồng.</p>
              <button type="button" className="btn-primary" onClick={() => setShowAdd(true)}>
                <UserPlus size={14} weight="bold" /> Thêm khách thuê ngay
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon"><MagnifyingGlass size={24} /></div>
              <p className="text-muted" style={{ margin: "0 0 var(--space-2)" }}>
                {search ? `Không tìm thấy khách thuê nào khớp với "${search}".` : "Không tìm thấy khách thuê nào phù hợp với bộ lọc hiện tại."}
              </p>
              <button type="button" className="btn-secondary" style={{ fontSize: "var(--text-xs)" }} onClick={() => { setSearch(""); setPropertyFilter("all"); setOccupancyFilter("all"); }}>
                Xóa tất cả bộ lọc
              </button>
            </div>
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Khách thuê</th>
                    <th>Phòng / Nhà trọ</th>
                    <th>Thường trú / Khai báo tạm trú</th>
                    <th>Biển số xe</th>
                    <th>Liên hệ khẩn cấp</th>
                    <th>CCCD 2 mặt</th>
                    <th style={{ textAlign: "right" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((tenant) => {
                    const contract = getTenantContract(tenant);
                    return (
                      <tr key={tenant.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ width: 32, height: 32, borderRadius: "var(--radius-md)", background: "var(--color-primary-light)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-primary)", flexShrink: 0 }}>
                              {tenant.fullName.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>{tenant.fullName}</div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
                                {tenant.phone && <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Phone size={11} /> {formatPhoneNumber(tenant.phone)}</span>}
                                {tenant.nationalId && <span>• CCCD: {tenant.nationalId}</span>}
                                {tenant.birthDate && <span>• NS: {formatDate(tenant.birthDate)}</span>}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {!contract ? (
                            <span className="badge neutral" style={{ fontSize: "11px" }}>Chưa gán phòng</span>
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <span className="badge ready" style={{ fontSize: "11px", display: "inline-flex", alignItems: "center", gap: 4, width: "fit-content" }}>
                                <Door size={12} weight="bold" /> Phòng {contract.roomNumber}
                              </span>
                              <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 3 }}>
                                <Buildings size={11} /> {contract.propertyName}
                              </span>
                            </div>
                          )}
                        </td>
                        <td style={{ maxWidth: 220 }}>
                          {tenant.hometown ? (
                            <span title={tenant.hometown} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "var(--text-xs)", color: "var(--color-fg-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              <MapPin size={13} style={{ color: "var(--color-primary)", flexShrink: 0 }} />
                              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tenant.hometown}</span>
                            </span>
                          ) : (
                            <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Chưa khai báo</span>
                          )}
                        </td>
                        <td>
                          {tenant.vehicleNumber ? (
                            <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 4, backgroundColor: "var(--color-bg-subtle)", border: "1px solid var(--color-border)", fontFamily: "var(--font-mono)", fontSize: "var(--text-xs)", fontWeight: 600 }}>
                              {tenant.vehicleNumber}
                            </span>
                          ) : (
                            <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>—</span>
                          )}
                        </td>
                        <td>
                          {tenant.emergencyContactName ? (
                            <div style={{ fontSize: "var(--text-xs)" }}>
                              <span style={{ fontWeight: 500, color: "var(--color-fg-2)" }}>{tenant.emergencyContactName}</span>
                              {tenant.emergencyContactPhone && (
                                <div style={{ color: "var(--color-fg-3)", marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                                  <Phone size={10} /> {tenant.emergencyContactPhone}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>—</span>
                          )}
                        </td>
                        <td>
                          {tenant.idCardFrontUrl || tenant.idCardBackUrl ? (
                            <button type="button" className="badge ready" style={{ border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px" }} onClick={() => setViewingIdCardsTenant(tenant)}>
                              <ImageIcon size={12} /> Xem CCCD
                            </button>
                          ) : (
                            <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Chưa có ảnh</span>
                          )}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="btn-ghost"
                              style={{ padding: "4px 10px", fontSize: "var(--text-xs)" }}
                              onClick={() => {
                                setEditingTenant(tenant);
                                setShowAdd(false);
                                requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
                              }}
                            >
                              <PencilSimple size={11} /> Sửa
                            </button>
                            <button type="button" className="btn-ghost" style={{ padding: "4px 10px", fontSize: "var(--text-xs)", color: "var(--color-danger, #ef4444)" }} onClick={() => setDeletingTenant(tenant)}>
                              <Trash size={11} /> Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ padding: "10px var(--space-3)", borderTop: "1px solid var(--color-border)", display: "flex", gap: 16, fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Users size={11} /> {filtered.length} / {tenants.length} khách thuê
              </span>
            </div>
          </div>
        )}
      </main>

      {viewingIdCardsTenant && <TenantIdCardsModal tenant={viewingIdCardsTenant} onClose={() => setViewingIdCardsTenant(null)} />}
      {deletingTenant && (
        <TenantDeleteModal
          tenant={deletingTenant}
          activeContract={getTenantContract(deletingTenant)}
          submittingDelete={submittingDelete}
          onConfirm={() => void handleConfirmDelete()}
          onClose={() => setDeletingTenant(null)}
        />
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            style={{
              position: "fixed",
              bottom: 24,
              right: 24,
              zIndex: 99999,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 18px",
              borderRadius: "var(--radius-md)",
              backgroundColor: toast.type === "success" ? "#059669" : "#dc2626",
              color: "#ffffff",
              boxShadow: "0 10px 25px rgba(0,0,0,0.25)",
              fontSize: "var(--text-xs)",
              fontWeight: 600,
            }}
          >
            {toast.type === "success" ? <Check size={16} weight="bold" /> : <WarningCircle size={16} weight="bold" />}
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} style={{ background: "transparent", border: "none", color: "#ffffff", cursor: "pointer", padding: 2, marginLeft: 4, display: "flex" }} aria-label="Đóng thông báo">
              <X size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
