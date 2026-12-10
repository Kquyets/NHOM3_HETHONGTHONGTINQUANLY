"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowCounterClockwise,
  Buildings,
  CheckCircle,
  Clock,
  Door,
  DownloadSimple,
  FileText,
  MagnifyingGlass,
  PenNib,
  PencilSimple,
  Phone,
  Plus,
  Printer,
  ShieldWarning,
  Trash,
  Users,
  WarningCircle,
  X,
  XCircle,
} from "@phosphor-icons/react";
import {
  CreateContractForm,
  type CreateContractPayload,
} from "../../components/contracts/create-contract-form";
import { LiquidateContractModal } from "../../components/contracts/liquidate-contract-modal";
import { ManageOccupantsModal } from "../../components/contracts/manage-occupants-modal";
import { PrintableContractModal } from "../../components/contracts/printable-contract-modal";
import { ElectronicSignatureModal } from "../../components/contracts/electronic-signature-modal";
import { EditContractTermsModal } from "../../components/contracts/edit-contract-terms-modal";
import { ApplicationsPanel } from "../../components/contracts/applications-panel";
import { AppointmentsPanel } from "../../components/contracts/appointments-panel";
import { AppHeader } from "../../components/layout/app-header";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import type { RentalApplicationDto } from "../../modules/applications/application.service";
import type { ViewingAppointmentRow } from "../../modules/explore/viewing-appointments.service";
import type { ContractRow, ContractStatus } from "../../modules/contracts/contract.service";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { TenantRow } from "../../modules/tenants/tenant.service";
import { exportTableToCsv } from "../../utils/export-csv";
import { formatPhoneNumber, money } from "../../utils/format";

const STATUS_CONFIG: Record<ContractStatus, { label: string; cls: string; Icon: React.ElementType }> = {
  draft: { label: "Nháp", cls: "badge", Icon: Clock },
  active: { label: "Đang hiệu lực", cls: "badge ready", Icon: CheckCircle },
  ended: { label: "Đã kết thúc", cls: "badge maintenance", Icon: ArrowCounterClockwise },
  cancelled: { label: "Đã hủy", cls: "badge", Icon: XCircle },
};

function formatDate(dateStr: string | null) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("vi-VN");
}

export default function ContractsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [applications, setApplications] = useState<RentalApplicationDto[]>([]);
  const [appointments, setAppointments] = useState<ViewingAppointmentRow[]>([]);
  const [activeTab, setActiveTab] = useState<"contracts" | "applications" | "appointments">("contracts");
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [allTenants, setAllTenants] = useState<TenantRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<ContractStatus | "all">("all");

  const [showAdd, setShowAdd] = useState(false);
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [printContract, setPrintContract] = useState<ContractRow | null>(null);
  const [showServiceContractModal, setShowServiceContractModal] = useState(false);
  const [managingOccupantsContract, setManagingOccupantsContract] = useState<ContractRow | null>(null);
  const [liquidatingContract, setLiquidatingContract] = useState<ContractRow | null>(null);
  const [signingContract, setSigningContract] = useState<ContractRow | null>(null);
  const [editingTermsContract, setEditingTermsContract] = useState<ContractRow | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    variant?: "danger" | "primary";
    action: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [contractsRes, propsRes, tenantsRes, appsRes, apptsRes] = await Promise.all([
        apiClient<{ contracts: ContractRow[] }>("/api/contracts"),
        apiClient<{ properties: PropertyRow[] }>("/api/properties"),
        apiClient<{ tenants: TenantRow[] }>("/api/tenants"),
        apiClient<{ applications: RentalApplicationDto[] }>("/api/applications").catch(() => ({ applications: [] })),
        apiClient<{ appointments: ViewingAppointmentRow[] }>("/api/appointments").catch(() => ({ appointments: [] })),
      ]);
      setContracts(contractsRes.contracts);
      setProperties(propsRes.properties);
      setAllTenants(tenantsRes.tenants);
      setApplications(appsRes.applications || []);
      setAppointments(apptsRes.appointments || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải danh sách hợp đồng.");
    } finally {
      setLoading(false);
    }
  }, []);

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
    void loadInitialData();
  }, [user, authLoading, router, loadInitialData]);

  const handleCreate = async (data: CreateContractPayload) => {
    try {
      setSubmittingAdd(true);
      await apiClient("/api/contracts", {
        method: "POST",
        body: JSON.stringify({
          roomId: data.roomId,
          startDate: data.startDate,
          endDate: data.endDate || null,
          monthlyRentSnapshot: Number(data.monthlyRentSnapshot),
          depositSnapshot: Number(data.depositSnapshot),
          paymentCycleMonths: data.paymentCycleMonths,
          handoverInventory: data.handoverInventory.trim() || null,
          tenantIds: data.tenantIds,
        }),
      });
      setShowAdd(false);
      await loadInitialData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tạo hợp đồng thất bại.");
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleUpdateStatus = (contract: ContractRow, status: ContractStatus) => {
    const labels: Record<ContractStatus, string> = {
      draft: "chuyển sang nháp",
      active: "kích hoạt",
      ended: "kết thúc",
      cancelled: "hủy",
    };
    setConfirmState({
      title: "Cập nhật trạng thái hợp đồng",
      message: `Bạn có chắc muốn ${labels[status]} hợp đồng Phòng ${contract.roomNumber} (${contract.propertyName})?`,
      confirmLabel: status === "active" ? "Kích hoạt hợp đồng" : "Xác nhận",
      variant: status === "active" ? "primary" : "danger",
      action: async () => {
        await apiClient(`/api/contracts/${contract.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        });
        await loadInitialData();
      },
    });
  };

  const handleDelete = (contract: ContractRow) => {
    setConfirmState({
      title: "Xóa hợp đồng",
      message: `Xóa hợp đồng Phòng ${contract.roomNumber} (${contract.propertyName})?`,
      confirmLabel: "Xóa hợp đồng",
      variant: "danger",
      action: async () => {
        await apiClient(`/api/contracts/${contract.id}`, { method: "DELETE" });
        await loadInitialData();
      },
    });
  };

  const filtered = contracts.filter((c) => {
    const matchesFilter = filterStatus === "all" || c.status === filterStatus;
    const tenantText = c.tenants?.map((t) => `${t.fullName} ${t.phone}`).join(" ") || "";
    const q = search.toLowerCase();
    return (
      matchesFilter &&
      (c.roomNumber.toLowerCase().includes(q) ||
        c.propertyName.toLowerCase().includes(q) ||
        tenantText.toLowerCase().includes(q))
    );
  });

  const statusCounts = contracts.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1;
    return acc;
  }, {});

  const exportCSV = () => {
    if (contracts.length === 0) return;
    exportTableToCsv(
      `Danh_sach_hop_dong_${new Date().toISOString().slice(0, 10)}`,
      ["Mã HĐ", "Phòng", "Tòa nhà", "Khách thuê chính", "Số điện thoại", "Ngày bắt đầu", "Ngày kết thúc", "Tiền thuê (VND)", "Chu kỳ (tháng)", "Tiền cọc (VND)", "Khấu trừ hư hại", "Khấu trừ điện nước", "Tiền cọc hoàn trả", "Trạng thái"],
      filtered.map((c) => [
        c.id,
        `P${c.roomNumber}`,
        c.propertyName,
        c.tenants?.[0]?.fullName || "",
        c.tenants?.[0]?.phone || "",
        c.startDate,
        c.endDate || "",
        c.monthlyRentSnapshot,
        c.paymentCycleMonths || 1,
        c.depositSnapshot,
        c.damageDeduction ?? 0,
        c.utilityDeduction ?? 0,
        c.depositRefundAmount ?? c.depositSnapshot,
        STATUS_CONFIG[c.status].label,
      ]),
    );
  };

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="main-container">
        <div className="page-title-row">
          <div>
            <h1 className="page-title">Hợp đồng thuê phòng</h1>
            <p className="page-desc">Quản lý hợp đồng thuê, bàn giao phòng và liên kết khách cư dân vào hệ thống.</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <button type="button" className="btn-secondary" onClick={() => setShowServiceContractModal(true)}>
              <Buildings size={15} />
              <span>Mẫu HĐ dịch vụ HManagers</span>
            </button>
            {contracts.length > 0 && (
              <button type="button" className="btn-secondary" onClick={exportCSV}>
                <DownloadSimple size={15} />
                <span>Xuất CSV</span>
              </button>
            )}
            <motion.button type="button" className="btn-primary" onClick={() => setShowAdd((v) => !v)} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Plus size={14} weight="bold" />
              <span>Lập hợp đồng mới</span>
            </motion.button>
          </div>
        </div>

        {error && (
          <div className="alert-error" role="alert" style={{ marginBottom: "var(--space-2)" }}>
            {error}
          </div>
        )}

        <AnimatePresence>
          {showAdd && (
            <motion.div className="panel" initial={{ opacity: 0, y: -16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: 0.98 }} style={{ marginBottom: "var(--space-3)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--space-2)" }}>
                <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 600, fontFamily: "var(--font-display)" }}>
                  Lập hợp đồng thuê phòng mới
                </h2>
                <button type="button" className="btn-ghost" style={{ padding: "5px 10px" }} onClick={() => setShowAdd(false)} aria-label="Đóng">
                  <X size={14} />
                </button>
              </div>
              <CreateContractForm submitting={submittingAdd} properties={properties} allTenants={allTenants} onSubmit={(data) => void handleCreate(data)} onCancel={() => setShowAdd(false)} />
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ display: "flex", gap: 8, marginBottom: "var(--space-2)", flexWrap: "wrap" }}>
          <button type="button" className={activeTab === "contracts" ? "btn-primary" : "btn-ghost"} style={{ padding: "6px 14px", fontSize: "var(--text-sm)" }} onClick={() => setActiveTab("contracts")}>
            Hợp đồng thuê ({contracts.length})
          </button>
          <button type="button" className={activeTab === "applications" ? "btn-primary" : "btn-ghost"} style={{ padding: "6px 14px", fontSize: "var(--text-sm)" }} onClick={() => setActiveTab("applications")}>
            Đơn đăng ký trực tuyến ({applications.filter((a) => a.status === "pending" || a.status === "approved").length})
          </button>
          <button type="button" className={activeTab === "appointments" ? "btn-primary" : "btn-ghost"} style={{ padding: "6px 14px", fontSize: "var(--text-sm)" }} onClick={() => setActiveTab("appointments")}>
            Lịch hẹn xem phòng ({appointments.filter((a) => a.status === "pending").length})
          </button>
        </div>

        {activeTab === "applications" ? (
          <ApplicationsPanel
            applications={applications}
            loading={loading}
            onRefresh={loadInitialData}
            onConvertedToContract={async () => {
              await loadInitialData();
              setActiveTab("contracts");
            }}
          />
        ) : activeTab === "appointments" ? (
          <AppointmentsPanel
            appointments={appointments}
            loading={loading}
            onRefresh={loadInitialData}
          />
        ) : (
          <>
        {contracts.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: "var(--space-2)" }}>
            {(["all", "draft", "active", "ended", "cancelled"] as const).map((s) => {
              const count = s === "all" ? contracts.length : (statusCounts[s] ?? 0);
              return (
                <button key={s} type="button" className={filterStatus === s ? "btn-primary" : "btn-ghost"} style={{ padding: "5px 14px", fontSize: "var(--text-sm)" }} onClick={() => setFilterStatus(s)}>
                  {s === "all" ? "Tất cả" : STATUS_CONFIG[s].label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {contracts.length > 0 && (
          <div style={{ position: "relative", marginBottom: "var(--space-2)" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <MagnifyingGlass size={15} />
            </span>
            <input type="search" className="form-control" style={{ paddingLeft: 34, maxWidth: 380 }} placeholder="Tìm theo phòng, nhà trọ, tên hoặc SĐT khách..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Tìm kiếm hợp đồng" />
          </div>
        )}

        {loading ? (
          <div className="card" style={{ padding: "var(--space-3)" }}><div className="skeleton" style={{ height: 48 }} /></div>
        ) : contracts.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon"><FileText size={28} /></div>
              <p className="text-muted" style={{ margin: "0 0 14px" }}>Chưa có hợp đồng nào. Tạo hợp đồng để bắt đầu bàn giao phòng cho khách.</p>
              <button type="button" className="btn-primary" onClick={() => setShowAdd(true)}>
                <Plus size={14} weight="bold" /> Lập hợp đồng ngay
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon"><MagnifyingGlass size={24} /></div>
              <p className="text-muted" style={{ margin: 0 }}>Không tìm thấy hợp đồng phù hợp với từ khóa.</p>
            </div>
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Phòng / Nhà trọ</th>
                    <th>Khách thuê phòng</th>
                    <th>Thời hạn thuê</th>
                    <th>Tiền thuê / tháng</th>
                    <th>Tiền đặt cọc</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: "right" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((contract) => {
                    const cfg = STATUS_CONFIG[contract.status];
                    const primaryTenant = contract.tenants?.[0];
                    const roommateCount = (contract.tenants?.length || 1) - 1;

                    return (
                      <tr key={contract.id}>
                        <td style={{ fontWeight: 600 }}>
                          <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                              <Door size={13} style={{ color: "var(--color-primary)" }} /> Phòng {contract.roomNumber}
                            </span>
                            <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 4 }}>
                              <Buildings size={11} /> {contract.propertyName}
                            </span>
                          </span>
                        </td>
                        <td>
                          {primaryTenant ? (
                            <div>
                              <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                                <span>{primaryTenant.fullName}</span>
                                {roommateCount > 0 && <span className="badge" style={{ fontSize: 10, padding: "1px 5px" }}>+{roommateCount} người</span>}
                              </div>
                              <div style={{ fontSize: 11.5, color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 4 }}>
                                <Phone size={12} /> {formatPhoneNumber(primaryTenant.phone)}
                              </div>
                            </div>
                          ) : (
                            <button type="button" onClick={() => setManagingOccupantsContract(contract)} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--color-warning)", background: "var(--color-warning-bg)", border: "1px solid var(--color-warning-border)", padding: "2px 8px", borderRadius: "var(--radius-full)", cursor: "pointer" }}>
                              <WarningCircle size={12} /> Chưa gán khách thuê
                            </button>
                          )}
                        </td>
                        <td className="text-muted" style={{ fontSize: "var(--text-xs)" }}>
                          <div>Bắt đầu: {formatDate(contract.startDate)}</div>
                          <div>Kết thúc: {formatDate(contract.endDate)}</div>
                        </td>
                        <td style={{ fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)", fontSize: "var(--text-sm)" }}>
                          <div style={{ fontWeight: 600 }}>{money.format(contract.monthlyRentSnapshot)}</div>
                          <span className="badge neutral" style={{ fontSize: 10, padding: "1px 5px", marginTop: 2, display: "inline-block" }}>{contract.paymentCycleMonths || 1} tháng / lần</span>
                        </td>
                        <td style={{ fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)", fontSize: "var(--text-sm)" }}>
                          <div>{money.format(contract.depositSnapshot)}</div>
                          {contract.status === "ended" && contract.depositRefundAmount !== null && contract.depositRefundAmount !== undefined && (
                            <div style={{ fontSize: 11, color: "var(--color-success)", fontWeight: 600, marginTop: 2 }}>
                              Hoàn: {money.format(contract.depositRefundAmount)}
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                            <span className={cfg.cls} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <cfg.Icon size={10} weight="fill" /> {cfg.label}
                            </span>
                            {contract.hashMismatch ? (
                              <span className="badge" style={{ fontSize: 10, background: "rgba(239,68,68,0.14)", color: "#dc2626", border: "1px solid rgba(239,68,68,0.3)", display: "inline-flex", alignItems: "center", gap: 3 }}>
                                <ShieldWarning size={10} weight="fill" /> Sai lệch SHA-256
                              </span>
                            ) : contract.lastSignedAt ? (
                              <span className="badge ready" style={{ fontSize: 10 }}>
                                Đã ký ĐT v{contract.version ?? 1}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "flex", gap: 5, justifyContent: "flex-end", flexWrap: "wrap" }}>
                            <button type="button" className="btn-secondary" style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }} onClick={() => setSigningContract(contract)} title="Ký điện tử OTP & Tải PDF xác thực">
                              <PenNib size={13} /> Ký ĐT / PDF
                            </button>
                            {(contract.status === "draft" || contract.status === "active") && (
                              <button type="button" className="btn-ghost" style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }} onClick={() => setEditingTermsContract(contract)} title="Chỉnh sửa điều khoản hợp đồng">
                                <PencilSimple size={13} /> Sửa ĐK
                              </button>
                            )}
                            <button type="button" className="btn-ghost" style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }} onClick={() => setPrintContract(contract)}>
                              <Printer size={13} /> In HĐ
                            </button>
                            <button type="button" className="btn-ghost" style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }} onClick={() => setManagingOccupantsContract(contract)}>
                              <Users size={13} /> Người ở
                            </button>
                            {contract.status === "draft" && (
                              <button type="button" className="btn-ghost" style={{ padding: "4px 8px", fontSize: "var(--text-xs)", color: "var(--color-success)" }} onClick={() => handleUpdateStatus(contract, "active")}>
                                <CheckCircle size={13} /> Kích hoạt
                              </button>
                            )}
                            {contract.status === "active" && (
                              <button type="button" className="btn-secondary" style={{ padding: "4px 8px", fontSize: "var(--text-xs)", color: "var(--color-primary)", gap: 4 }} onClick={() => setLiquidatingContract(contract)}>
                                <ArrowCounterClockwise size={13} /> Thanh lý cọc
                              </button>
                            )}
                            {(contract.status === "draft" || contract.status === "cancelled") && user?.role === "owner" && (
                              <button type="button" className="btn-ghost" style={{ padding: "4px 8px", fontSize: "var(--text-xs)", color: "var(--color-danger)" }} onClick={() => handleDelete(contract)}>
                                <Trash size={13} /> Xóa
                              </button>
                            )}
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
                <FileText size={11} /> {filtered.length} / {contracts.length} hợp đồng
              </span>
              {statusCounts.active && (
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <CheckCircle size={11} weight="fill" style={{ color: "var(--color-success)" }} />
                  {statusCounts.active} đang hiệu lực
                </span>
              )}
            </div>
          </div>
        )}
          </>
        )}
      </main>

      {printContract && (
        <PrintableContractModal contract={printContract} initialTemplate="rental" onClose={() => setPrintContract(null)} />
      )}
      {showServiceContractModal && (
        <PrintableContractModal contract={contracts[0] || null} initialTemplate="service" onClose={() => setShowServiceContractModal(false)} />
      )}
      {managingOccupantsContract && (
        <ManageOccupantsModal contract={managingOccupantsContract} allTenants={allTenants} onClose={() => setManagingOccupantsContract(null)} onRefresh={loadInitialData} />
      )}
      {liquidatingContract && (
        <LiquidateContractModal contract={liquidatingContract} onClose={() => setLiquidatingContract(null)} onLiquidated={loadInitialData} />
      )}
      <AnimatePresence>
        {signingContract && (
          <ElectronicSignatureModal
            contract={signingContract}
            userRole={user?.role}
            onClose={() => setSigningContract(null)}
            onSigned={() => void loadInitialData()}
          />
        )}
        {editingTermsContract && (
          <EditContractTermsModal
            contract={editingTermsContract}
            onClose={() => setEditingTermsContract(null)}
            onUpdated={loadInitialData}
          />
        )}
      </AnimatePresence>
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? "Xác nhận"}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel ?? "Xác nhận"}
        variant={confirmState?.variant ?? "danger"}
        loading={confirmLoading}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.action();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Thao tác thất bại.");
          } finally {
            setConfirmLoading(false);
            setConfirmState(null);
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
