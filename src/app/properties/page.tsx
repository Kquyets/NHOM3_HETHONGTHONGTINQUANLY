"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Buildings, ListDashes, Plus, SquaresFour, X } from "@phosphor-icons/react";
import { AppHeader } from "../../components/layout/app-header";
import { PropertyCard } from "../../components/properties/property-card";
import {
  AddPropertyPanel,
  AddRoomPanel,
  BankSettingsPanel,
} from "../../components/properties/property-forms";
import { PropertyMembersModal } from "../../components/properties/property-members-modal";
import type { PropertyWithRooms } from "../../components/properties/property-rooms-grid";
import { RoomEditModal } from "../../components/properties/room-edit-modal";
import { RoomListingModal } from "../../components/properties/room-listing-modal";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";
import { validatePositiveNumber } from "../../utils/form-validation";

export default function PropertiesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [properties, setProperties] = useState<PropertyWithRooms[]>([]);
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showAddProp, setShowAddProp] = useState(false);
  const [propName, setPropName] = useState("");
  const [propAddress, setPropAddress] = useState("");
  const [propBankCode, setPropBankCode] = useState("");
  const [propBankAccount, setPropBankAccount] = useState("");
  const [propAccountHolder, setPropAccountHolder] = useState("");
  const [submittingProp, setSubmittingProp] = useState(false);

  const [editingBankProp, setEditingBankProp] = useState<PropertyRow | null>(null);
  const [editBankCode, setEditBankCode] = useState("");
  const [editBankAccount, setEditBankAccount] = useState("");
  const [editAccountHolder, setEditAccountHolder] = useState("");
  const [submittingBank, setSubmittingBank] = useState(false);

  const [managingMembersProp, setManagingMembersProp] = useState<PropertyRow | null>(null);
  const [editingListingRoom, setEditingListingRoom] = useState<{ room: RoomRow; property: PropertyWithRooms } | null>(null);
  const [editingRoom, setEditingRoom] = useState<{ room: RoomRow; property: PropertyWithRooms } | null>(null);

  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [roomNumber, setRoomNumber] = useState("");
  const [roomRent, setRoomRent] = useState("");
  const [roomArea, setRoomArea] = useState("");
  const [roomFloor, setRoomFloor] = useState("1");
  const [roomMaxOccupants, setRoomMaxOccupants] = useState("2");
  const [selectedFurniture, setSelectedFurniture] = useState<string[]>([
    "Điều hòa",
    "Bình nóng lạnh",
    "Giường ngủ",
    "Tủ quần áo",
  ]);
  const [submittingRoom, setSubmittingRoom] = useState(false);

  const [floorFilterByProp, setFloorFilterByProp] = useState<Record<string, string>>({});
  const [showArchivedByProp, setShowArchivedByProp] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [activePropertyId, setActivePropertyId] = useState<string>("all");
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    action: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadProperties = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [propRes, contractRes] = await Promise.all([
        apiClient<{ properties: PropertyRow[] }>("/api/properties"),
        apiClient<{ contracts: ContractRow[] }>("/api/contracts").catch(() => ({ contracts: [] })),
      ]);
      setContracts(contractRes.contracts || []);

      const withRooms: PropertyWithRooms[] = await Promise.all(
        propRes.properties.map(async (prop) => {
          try {
            const roomRes = await apiClient<{ rooms: RoomRow[] }>(`/api/properties/${prop.id}/rooms`);
            return { ...prop, rooms: roomRes.rooms };
          } catch {
            return { ...prop, rooms: [] };
          }
        }),
      );
      setProperties(withRooms);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải danh sách nhà trọ.");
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
    void loadProperties();
  }, [user, authLoading, router, loadProperties]);

  const handleCreateProperty = async (e: FormEvent) => {
    e.preventDefault();
    if (!propName.trim()) return;
    try {
      setSubmittingProp(true);
      await apiClient("/api/properties", {
        method: "POST",
        body: JSON.stringify({
          name: propName.trim(),
          address: propAddress.trim() || null,
          bankCode: propBankCode || null,
          bankAccount: propBankAccount.trim() || null,
          accountHolder: propAccountHolder.trim() || null,
        }),
      });
      setPropName("");
      setPropAddress("");
      setPropBankCode("");
      setPropBankAccount("");
      setPropAccountHolder("");
      setShowAddProp(false);
      await loadProperties();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tạo nhà trọ thất bại.");
    } finally {
      setSubmittingProp(false);
    }
  };

  const handleSaveBank = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingBankProp) return;
    try {
      setSubmittingBank(true);
      await apiClient(`/api/properties/${editingBankProp.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          bankCode: editBankCode || null,
          bankAccount: editBankAccount.trim() || null,
          accountHolder: editAccountHolder.trim() || null,
        }),
      });
      setEditingBankProp(null);
      await loadProperties();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cập nhật tài khoản ngân hàng thất bại.");
    } finally {
      setSubmittingBank(false);
    }
  };

  const handleCreateRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPropId || !roomNumber.trim() || !roomRent) return;

    const rentErr = validatePositiveNumber(roomRent, "Tiền thuê phòng");
    if (rentErr) {
      setError(rentErr);
      return;
    }
    if (roomArea) {
      const areaErr = validatePositiveNumber(roomArea, "Diện tích phòng");
      if (areaErr) {
        setError(areaErr);
        return;
      }
    }

    try {
      setSubmittingRoom(true);
      setError(null);
      await apiClient(`/api/properties/${selectedPropId}/rooms`, {
        method: "POST",
        body: JSON.stringify({
          roomNumber: roomNumber.trim(),
          monthlyRent: Number(roomRent),
          areaM2: roomArea ? Number(roomArea) : null,
          floor: roomFloor ? Number(roomFloor) : 1,
          maxOccupants: roomMaxOccupants ? Number(roomMaxOccupants) : 2,
          furnitureList: selectedFurniture,
        }),
      });
      setRoomNumber("");
      setRoomRent("");
      setRoomArea("");
      setRoomFloor("1");
      setRoomMaxOccupants("2");
      setSelectedFurniture(["Điều hòa", "Bình nóng lạnh", "Giường ngủ", "Tủ quần áo"]);
      setSelectedPropId(null);
      await loadProperties();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Thêm phòng thất bại.");
    } finally {
      setSubmittingRoom(false);
    }
  };

  const handleToggleArchiveRoom = async (room: RoomRow) => {
    try {
      await apiClient(`/api/rooms/${room.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isArchived: !room.isArchived }),
      });
      await loadProperties();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể thay đổi lưu trữ phòng.");
    }
  };

  const handleToggleRoomStatus = async (propertyId: string, roomId: string, currentStatus: "ready" | "maintenance") => {
    const nextStatus = currentStatus === "ready" ? "maintenance" : "ready";
    try {
      await apiClient(`/api/properties/${propertyId}/rooms/${roomId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadProperties();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật trạng thái phòng.");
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

  const displayedProperties = properties.filter(
    (p) => activePropertyId === "all" || p.id === activePropertyId,
  );
  const allDisplayedRooms = displayedProperties.flatMap((p) => p.rooms);
  const occupiedCount = allDisplayedRooms.filter((r) =>
    contracts.some((c) => c.roomId === r.id && c.status === "active"),
  ).length;
  const maintenanceCount = allDisplayedRooms.filter((r) => r.status === "maintenance" && !r.isArchived).length;
  const vacantCount = Math.max(0, allDisplayedRooms.length - occupiedCount - maintenanceCount);

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="main-container">
        <motion.div className="page-title-row" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <div>
            <h1 className="page-title">Nhà trọ &amp; Phòng</h1>
            <p className="page-desc">Tạo và cấu hình nhà trọ, danh sách phòng và bảng giá.</p>
          </div>
          {user?.role === "owner" && (
            <button
              type="button"
              className={showAddProp ? "btn-secondary" : "btn-primary"}
              onClick={() => {
                setShowAddProp(!showAddProp);
                setSelectedPropId(null);
              }}
            >
              {showAddProp ? <X size={14} /> : <Plus size={14} weight="bold" />}
              {showAddProp ? "Đóng" : "Thêm nhà trọ"}
            </button>
          )}
        </motion.div>

        {properties.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              backgroundColor: "var(--color-bg-panel, #ffffff)",
              padding: "12px 18px",
              borderRadius: "var(--radius-lg, 12px)",
              border: "1px solid var(--color-border)",
              marginBottom: "var(--space-3)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: "var(--text-xs)", fontWeight: 700, color: "var(--color-fg-3)", textTransform: "uppercase" }}>
                Đang quản lý:
              </span>
              <select
                className="form-control"
                style={{ fontWeight: 600, minWidth: 220, maxWidth: 320, padding: "6px 12px", height: "auto" }}
                value={activePropertyId}
                onChange={(e) => setActivePropertyId(e.target.value)}
              >
                <option value="all">Tất cả nhà trọ ({properties.reduce((s, p) => s + p.rooms.length, 0)} phòng)</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.rooms.length} phòng)
                  </option>
                ))}
              </select>

              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <span className="badge ready" style={{ fontSize: "11px", padding: "3px 8px" }}>Đang ở: <strong>{occupiedCount}</strong></span>
                <span className="badge neutral" style={{ fontSize: "11px", padding: "3px 8px" }}>Trống: <strong>{vacantCount}</strong></span>
                <span className="badge maintenance" style={{ fontSize: "11px", padding: "3px 8px" }}>Bảo trì: <strong>{maintenanceCount}</strong></span>
              </div>
            </div>

            <div style={{ display: "inline-flex", padding: 3, backgroundColor: "var(--color-bg-subtle)", borderRadius: 8, border: "1px solid var(--color-border)" }}>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "5px 12px",
                  borderRadius: 6,
                  fontSize: "var(--text-xs)",
                  fontWeight: viewMode === "grid" ? 600 : 500,
                  border: "none",
                  backgroundColor: viewMode === "grid" ? "var(--color-primary)" : "transparent",
                  color: viewMode === "grid" ? "#ffffff" : "var(--color-fg-2)",
                  cursor: "pointer",
                }}
              >
                <SquaresFour size={14} weight={viewMode === "grid" ? "fill" : "regular"} /> Sơ đồ phòng
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "5px 12px",
                  borderRadius: 6,
                  fontSize: "var(--text-xs)",
                  fontWeight: viewMode === "table" ? 600 : 500,
                  border: "none",
                  backgroundColor: viewMode === "table" ? "var(--color-primary)" : "transparent",
                  color: viewMode === "table" ? "#ffffff" : "var(--color-fg-2)",
                  cursor: "pointer",
                }}
              >
                <ListDashes size={14} weight={viewMode === "table" ? "bold" : "regular"} /> Danh sách
              </button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {error && (
            <motion.div className="alert-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ marginBottom: "var(--space-2)" }}>
              {error}
            </motion.div>
          )}
          {showAddProp && (
            <AddPropertyPanel
              propName={propName}
              propAddress={propAddress}
              propBankCode={propBankCode}
              propBankAccount={propBankAccount}
              propAccountHolder={propAccountHolder}
              submitting={submittingProp}
              onPropNameChange={setPropName}
              onPropAddressChange={setPropAddress}
              onBankCodeChange={setPropBankCode}
              onBankAccountChange={setPropBankAccount}
              onAccountHolderChange={setPropAccountHolder}
              onSubmit={handleCreateProperty}
              onClose={() => setShowAddProp(false)}
            />
          )}
          {editingBankProp && (
            <BankSettingsPanel
              property={editingBankProp}
              bankCode={editBankCode}
              bankAccount={editBankAccount}
              accountHolder={editAccountHolder}
              submitting={submittingBank}
              onBankCodeChange={setEditBankCode}
              onBankAccountChange={setEditBankAccount}
              onAccountHolderChange={setEditAccountHolder}
              onSubmit={handleSaveBank}
              onClose={() => setEditingBankProp(null)}
            />
          )}
          {selectedPropId && (
            <AddRoomPanel
              propertyName={properties.find((p) => p.id === selectedPropId)?.name ?? ""}
              roomNumber={roomNumber}
              roomRent={roomRent}
              roomArea={roomArea}
              roomFloor={roomFloor}
              roomMaxOccupants={roomMaxOccupants}
              selectedFurniture={selectedFurniture}
              submitting={submittingRoom}
              onRoomNumberChange={setRoomNumber}
              onRoomRentChange={setRoomRent}
              onRoomAreaChange={setRoomArea}
              onRoomFloorChange={setRoomFloor}
              onRoomMaxOccupantsChange={setRoomMaxOccupants}
              onToggleFurniture={(item) =>
                setSelectedFurniture((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]))
              }
              onSubmit={handleCreateRoom}
              onClose={() => setSelectedPropId(null)}
            />
          )}
        </AnimatePresence>

        {loading ? (
          <div className="card skeleton" style={{ height: 220 }} />
        ) : properties.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon"><Buildings size={28} /></div>
              <p className="text-muted" style={{ margin: 0 }}>Bạn chưa có nhà trọ nào. Hãy thêm nhà trọ để bắt đầu quản lý.</p>
              {user?.role === "owner" && (
                <button type="button" className="btn-primary" onClick={() => setShowAddProp(true)}>
                  <Plus size={14} weight="bold" /> Thêm nhà trọ ngay
                </button>
              )}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {displayedProperties.map((prop, pi) => (
              <PropertyCard
                key={prop.id}
                prop={prop}
                index={pi}
                contracts={contracts}
                viewMode={viewMode}
                isOwner={user?.role === "owner"}
                currentFloor={floorFilterByProp[prop.id] || "all"}
                showArchived={showArchivedByProp[prop.id] || false}
                onFloorChange={(fl) => setFloorFilterByProp((prev) => ({ ...prev, [prop.id]: fl }))}
                onShowArchivedChange={(s) => setShowArchivedByProp((prev) => ({ ...prev, [prop.id]: s }))}
                onManageMembers={setManagingMembersProp}
                onEditBank={(p) => {
                  setEditingBankProp(p);
                  setEditBankCode(p.bankCode ?? "");
                  setEditBankAccount(p.bankAccount ?? "");
                  setEditAccountHolder(p.accountHolder ?? "");
                  setShowAddProp(false);
                  setSelectedPropId(null);
                }}
                onAddRoom={(pid) => {
                  setSelectedPropId(pid);
                  setShowAddProp(false);
                  setEditingBankProp(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onDeleteProperty={(pid, name) =>
                  setConfirmState({
                    title: "Xóa nhà trọ",
                    message: `Bạn có chắc muốn xóa nhà trọ "${name}" và toàn bộ phòng thuộc nhà này?`,
                    confirmLabel: "Xóa nhà trọ",
                    action: async () => {
                      await apiClient(`/api/properties/${pid}`, { method: "DELETE" });
                      await loadProperties();
                    },
                  })
                }
                onEditRoom={(room, property) => setEditingRoom({ room, property })}
                onEditListing={(room, property) => setEditingListingRoom({ room, property })}
                onToggleStatus={(pid, rid, st) => void handleToggleRoomStatus(pid, rid, st)}
                onToggleArchive={(room) => void handleToggleArchiveRoom(room)}
                onDeleteRoom={(pid, rid, roomNum) =>
                  setConfirmState({
                    title: "Xóa phòng trọ",
                    message: `Bạn có chắc muốn xóa phòng ${roomNum}? Hành động này không thể hoàn tác.`,
                    confirmLabel: "Xóa phòng",
                    action: async () => {
                      await apiClient(`/api/properties/${pid}/rooms/${rid}`, { method: "DELETE" });
                      await loadProperties();
                    },
                  })
                }
              />
            ))}
          </div>
        )}
      </main>

      {managingMembersProp && (
        <PropertyMembersModal property={managingMembersProp} onClose={() => setManagingMembersProp(null)} />
      )}
      {editingListingRoom && (
        <RoomListingModal
          room={editingListingRoom.room}
          propertyName={editingListingRoom.property.name}
          defaultAddress={editingListingRoom.property.address}
          onClose={() => setEditingListingRoom(null)}
          onUpdated={(updated) => {
            setProperties((prev) =>
              prev.map((p) =>
                p.id === editingListingRoom.property.id
                  ? { ...p, rooms: p.rooms.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)) }
                  : p,
              ),
            );
          }}
        />
      )}
      {editingRoom && (
        <RoomEditModal
          room={editingRoom.room}
          propertyName={editingRoom.property.name}
          onClose={() => setEditingRoom(null)}
          onUpdated={(updated) => {
            setProperties((prev) =>
              prev.map((p) =>
                p.id === editingRoom.property.id
                  ? { ...p, rooms: p.rooms.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)) }
                  : p,
              ),
            );
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? "Xác nhận"}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel ?? "Xác nhận"}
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
