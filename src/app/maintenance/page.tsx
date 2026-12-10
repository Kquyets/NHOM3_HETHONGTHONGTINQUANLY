"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Check, Plus, Wrench, X } from "@phosphor-icons/react";
import { AppHeader } from "../../components/layout/app-header";
import {
  CATEGORY_CONFIG,
  PRIORITY_CONFIG,
  STATUS_CONFIG,
} from "../../components/maintenance/maintenance-config";
import { MaintenanceCreatePanel } from "../../components/maintenance/maintenance-create-panel";
import { MaintenanceResolveModal } from "../../components/maintenance/maintenance-resolve-modal";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import { formatPhoneNumber, money } from "../../utils/format";
import type {
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceRow,
  MaintenanceStatus,
} from "../../modules/maintenance/maintenance.service";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";

export default function MaintenancePage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [requests, setRequests] = useState<MaintenanceRow[]>([]);
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | MaintenanceStatus>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [cPropertyId, setCPropertyId] = useState("");
  const [cRoomId, setCRoomId] = useState("");
  const [cTitle, setCTitle] = useState("");
  const [cCategory, setCCategory] = useState<MaintenanceCategory>("plumbing");
  const [cPriority, setCPriority] = useState<MaintenancePriority>("medium");
  const [cDescription, setCDescription] = useState("");
  const [cPhotoUrl, setCPhotoUrl] = useState("");
  const [resolvingRequest, setResolvingRequest] = useState<MaintenanceRow | null>(null);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const url =
        selectedPropertyId !== "all"
          ? `/api/maintenance?propertyId=${selectedPropertyId}`
          : "/api/maintenance";
      const res = await apiClient<{ requests: MaintenanceRow[] }>(url);
      setRequests(res.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải danh sách sự cố.");
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId]);

  const loadProperties = useCallback(async () => {
    try {
      const res = await apiClient<{ properties: PropertyRow[] }>("/api/properties");
      setProperties(res.properties);
    } catch {
      // ignore
    }
  }, []);

  const loadRoomsForProperty = useCallback(async (propertyId: string) => {
    if (!propertyId) {
      setRooms([]);
      return;
    }
    try {
      const res = await apiClient<{ rooms: RoomRow[] }>(`/api/properties/${propertyId}/rooms`);
      setRooms(res.rooms);
    } catch {
      setRooms([]);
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
    void loadProperties();
    void loadRequests();
  }, [user, authLoading, router, loadProperties, loadRequests]);

  const handleCreateRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!cRoomId) return;

    try {
      setSubmittingCreate(true);
      await apiClient("/api/maintenance", {
        method: "POST",
        body: JSON.stringify({
          roomId: cRoomId,
          title: cTitle.trim(),
          category: cCategory,
          priority: cPriority,
          description: cDescription.trim(),
          photoUrl: cPhotoUrl.trim() || undefined,
        }),
      });
      setShowCreate(false);
      setCTitle("");
      setCDescription("");
      setCPhotoUrl("");
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tạo yêu cầu sửa chữa thất bại.");
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleUpdateStatus = async (
    requestId: string,
    status: MaintenanceStatus,
    options?: {
      notes?: string;
      cost?: number;
      payer?: string;
      contractorName?: string;
      contractorPhone?: string;
    },
  ) => {
    try {
      await apiClient(`/api/maintenance/${requestId}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          resolutionNotes: options?.notes ?? null,
          cost: options?.cost,
          payer: options?.payer,
          contractorName: options?.contractorName || null,
          contractorPhone: options?.contractorPhone || null,
        }),
      });
      await loadRequests();
      setResolvingRequest(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cập nhật trạng thái sự cố thất bại.");
    }
  };

  const filteredRequests = requests.filter(
    (r) => filterStatus === "all" || r.status === filterStatus,
  );

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="main-container">
        <div className="page-title-row">
          <div>
            <h1 className="page-title">Quản lý Sự cố &amp; Sửa chữa</h1>
            <p className="page-desc">
              Theo dõi báo hỏng hóc, sửa chữa điện nước, thiết bị từ khách thuê.
            </p>
          </div>
          <button
            type="button"
            className={showCreate ? "btn-secondary" : "btn-primary"}
            onClick={() => setShowCreate(!showCreate)}
          >
            {showCreate ? <X size={14} /> : <Plus size={14} weight="bold" />}
            {showCreate ? "Đóng" : "Báo sự cố mới"}
          </button>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              className="alert-error"
              role="alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              style={{ marginBottom: "var(--space-2)" }}
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showCreate && (
            <MaintenanceCreatePanel
              properties={properties}
              rooms={rooms}
              cPropertyId={cPropertyId}
              cRoomId={cRoomId}
              cTitle={cTitle}
              cCategory={cCategory}
              cPriority={cPriority}
              cDescription={cDescription}
              cPhotoUrl={cPhotoUrl}
              submittingCreate={submittingCreate}
              onPropertyChange={(pid) => {
                setCPropertyId(pid);
                void loadRoomsForProperty(pid);
              }}
              onRoomChange={setCRoomId}
              onTitleChange={setCTitle}
              onCategoryChange={setCCategory}
              onPriorityChange={setCPriority}
              onDescriptionChange={setCDescription}
              onPhotoUrlChange={setCPhotoUrl}
              onSubmit={handleCreateRequest}
              onClose={() => setShowCreate(false)}
            />
          )}
        </AnimatePresence>

        <div style={{ display: "flex", gap: 10, marginBottom: "var(--space-2)", flexWrap: "wrap", alignItems: "center" }}>
          {properties.length > 0 && (
            <select
              className="form-control"
              style={{ width: "auto", minWidth: 180 }}
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
            >
              <option value="all">Tất cả nhà trọ</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(["all", "pending", "in_progress", "resolved", "cancelled"] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={filterStatus === s ? "btn-primary" : "btn-ghost"}
                style={{ padding: "4px 12px", fontSize: "var(--text-xs)" }}
                onClick={() => setFilterStatus(s)}
              >
                {s === "all" ? "Tất cả" : STATUS_CONFIG[s].label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="card" style={{ padding: "var(--space-3)" }}>
            <div className="skeleton" style={{ height: 40, marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 40 }} />
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon">
                <Wrench size={28} />
              </div>
              <p className="text-muted" style={{ margin: 0 }}>
                Không có sự cố nào cần xử lý.
              </p>
            </div>
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sự cố</th>
                    <th>Phòng / Nhà</th>
                    <th>Người báo</th>
                    <th>Mức độ</th>
                    <th>Chi phí &amp; Bên chịu</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: "right" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((req) => {
                    const cat = CATEGORY_CONFIG[req.category];
                    const prio = PRIORITY_CONFIG[req.priority];
                    const st = STATUS_CONFIG[req.status];

                    return (
                      <tr key={req.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                            <div style={{ color: cat.color, marginTop: 2 }}>
                              <cat.Icon size={16} weight="fill" />
                            </div>
                            <div>
                              <strong style={{ fontSize: "var(--text-sm)" }}>{req.title}</strong>
                              <p
                                className="text-muted"
                                style={{
                                  margin: "2px 0 0",
                                  fontSize: "var(--text-xs)",
                                  maxWidth: 300,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {req.description}
                              </p>
                              {req.photoUrl && (
                                <a
                                  href={req.photoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    fontSize: "11px",
                                    color: "var(--color-primary)",
                                    display: "inline-block",
                                    marginTop: 2,
                                    textDecoration: "underline",
                                  }}
                                >
                                  Xem ảnh sự cố
                                </a>
                              )}
                              {req.resolutionNotes && (
                                <p style={{ margin: "3px 0 0", fontSize: "11px", color: "var(--color-success)" }}>
                                  ✓ Xử lý: {req.resolutionNotes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column" }}>
                            <strong>Phòng {req.roomNumber}</strong>
                            <span className="text-muted" style={{ fontSize: "var(--text-xs)" }}>
                              {req.propertyName}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", fontSize: "var(--text-xs)" }}>
                            <span>{req.tenantName || "Chủ trọ tạo"}</span>
                            {req.tenantPhone && <span className="text-muted">{req.tenantPhone}</span>}
                          </div>
                        </td>
                        <td>
                          <span className={prio.badgeCls} style={{ fontSize: "11px" }}>
                            {prio.label}
                          </span>
                        </td>
                        <td>
                          {req.cost && req.cost > 0 ? (
                            <div style={{ fontSize: "var(--text-xs)" }}>
                              <strong style={{ color: "var(--color-primary)" }}>{money.format(req.cost)}</strong>
                              <div className="text-muted" style={{ fontSize: "11px" }}>
                                {req.payer === "owner"
                                  ? "Chủ trọ chịu"
                                  : req.payer === "tenant"
                                    ? "Khách thuê chịu"
                                    : "Trừ tiền cọc"}
                              </div>
                              {req.contractorName && (
                                <div style={{ fontSize: "11px", color: "var(--color-fg-3)" }}>
                                  Thợ: {req.contractorName}{" "}
                                  {req.contractorPhone ? `(${formatPhoneNumber(req.contractorPhone)})` : ""}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted" style={{ fontSize: "var(--text-xs)" }}>
                              Chưa ghi nhận
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={st.cls} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "11px" }}>
                            <st.Icon size={11} weight="fill" />
                            {st.label}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                            {req.status === "pending" && (
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }}
                                onClick={() => void handleUpdateStatus(req.id, "in_progress")}
                              >
                                Tiếp nhận
                              </button>
                            )}

                            {(req.status === "pending" || req.status === "in_progress") && (
                              <button
                                type="button"
                                className="btn-primary"
                                style={{ padding: "4px 8px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
                                onClick={() => setResolvingRequest(req)}
                              >
                                <Check size={12} weight="bold" /> Xong
                              </button>
                            )}

                            {req.status !== "cancelled" && req.status !== "resolved" && (
                              <button
                                type="button"
                                className="btn-ghost"
                                style={{ padding: "4px 6px", fontSize: "var(--text-xs)", color: "var(--color-danger)" }}
                                onClick={() => void handleUpdateStatus(req.id, "cancelled")}
                                title="Hủy bỏ sự cố"
                              >
                                Hủy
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
          </div>
        )}

        <AnimatePresence>
          {resolvingRequest && (
            <MaintenanceResolveModal
              request={resolvingRequest}
              onClose={() => setResolvingRequest(null)}
              onConfirm={(reqId, opts) => handleUpdateStatus(reqId, "resolved", opts)}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
