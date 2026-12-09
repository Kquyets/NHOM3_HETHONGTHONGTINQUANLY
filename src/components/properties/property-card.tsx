"use client";

import { motion } from "motion/react";
import {
  CheckCircle,
  CreditCard,
  MapPin,
  PencilSimple,
  Plus,
  ShieldCheck,
  Trash,
  Wrench,
} from "@phosphor-icons/react";
import { PropertyRoomsView, type PropertyWithRooms } from "./property-rooms-grid";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type { RoomRow } from "../../modules/rooms/room.service";

type PropertyCardProps = {
  prop: PropertyWithRooms;
  index: number;
  contracts: ContractRow[];
  viewMode: "grid" | "table";
  isOwner: boolean;
  currentFloor: string;
  showArchived: boolean;
  onFloorChange: (floor: string) => void;
  onShowArchivedChange: (show: boolean) => void;
  onManageMembers: (prop: PropertyWithRooms) => void;
  onEditBank: (prop: PropertyWithRooms) => void;
  onAddRoom: (propId: string) => void;
  onDeleteProperty: (propId: string, name: string) => void;
  onEditRoom: (room: RoomRow, prop: PropertyWithRooms) => void;
  onEditListing: (room: RoomRow, prop: PropertyWithRooms) => void;
  onToggleStatus: (propertyId: string, roomId: string, status: "ready" | "maintenance") => void;
  onToggleArchive: (room: RoomRow) => void;
  onDeleteRoom: (propertyId: string, roomId: string, roomNumber: string) => void;
};

export function PropertyCard({
  prop,
  index,
  contracts,
  viewMode,
  isOwner,
  currentFloor,
  showArchived,
  onFloorChange,
  onShowArchivedChange,
  onManageMembers,
  onEditBank,
  onAddRoom,
  onDeleteProperty,
  onEditRoom,
  onEditListing,
  onToggleStatus,
  onToggleArchive,
  onDeleteRoom,
}: PropertyCardProps) {
  const distinctFloors = Array.from(
    new Set(prop.rooms.map((r) => (r.floor != null ? r.floor : 1))),
  ).sort((a, b) => a - b);

  const displayRooms = prop.rooms.filter((r) => {
    if (!showArchived && r.isArchived) return false;
    if (currentFloor !== "all" && String(r.floor ?? 1) !== currentFloor) return false;
    return true;
  });

  return (
    <motion.article
      className="card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
    >
      <header className="card-header">
        <div>
          <h2 className="card-title">{prop.name}</h2>
          <p className="text-muted text-sm" style={{ marginTop: 3, display: "flex", alignItems: "center", gap: 4 }}>
            <MapPin size={12} />
            {prop.address ?? "Chưa cập nhật địa chỉ"}
          </p>
          {prop.bankAccount ? (
            <p style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 6, fontSize: "var(--text-xs)", color: "var(--color-primary)", fontWeight: 500 }}>
              <CreditCard size={13} weight="fill" />
              <span>
                STK: <strong>{prop.bankCode ? `${prop.bankCode} ` : ""}{prop.bankAccount}</strong> ({prop.accountHolder ?? "Chủ nhà"})
              </span>
            </p>
          ) : (
            <p style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 4, fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
              <CreditCard size={13} />
              <span>Chưa thiết lập STK nhận tiền VietQR</span>
            </p>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {isOwner && (
            <button type="button" className="btn-secondary" style={{ padding: "6px 12px", fontSize: "var(--text-sm)", gap: 5 }} onClick={() => onManageMembers(prop)}>
              <ShieldCheck size={14} /> Ban quản lý
            </button>
          )}
          {isOwner && (
            <button type="button" className="btn-secondary" style={{ padding: "6px 12px", fontSize: "var(--text-sm)", gap: 5 }} onClick={() => onEditBank(prop)}>
              <CreditCard size={13} /> {prop.bankAccount ? "Sửa STK" : "Cài STK"}
            </button>
          )}
          <button type="button" className="btn-primary" style={{ padding: "6px 14px", fontSize: "var(--text-sm)" }} onClick={() => onAddRoom(prop.id)}>
            <Plus size={12} weight="bold" /> Thêm phòng
          </button>
          {isOwner && (
            <button type="button" className="btn-ghost" style={{ padding: "6px 12px", fontSize: "var(--text-sm)" }} onClick={() => onDeleteProperty(prop.id, prop.name)} title="Xóa nhà trọ">
              <Trash size={13} /> Xóa
            </button>
          )}
        </div>
      </header>

      {prop.rooms.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px var(--space-3)",
            backgroundColor: "var(--color-bg-subtle)",
            borderBottom: "1px solid var(--color-border)",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", fontWeight: 600 }}>Tầng:</span>
            <button
              type="button"
              onClick={() => onFloorChange("all")}
              style={{
                padding: "3px 10px",
                borderRadius: 14,
                fontSize: "var(--text-xs)",
                border: "none",
                backgroundColor: currentFloor === "all" ? "var(--color-primary)" : "transparent",
                color: currentFloor === "all" ? "#fff" : "var(--color-fg-2)",
                fontWeight: currentFloor === "all" ? 600 : 400,
                cursor: "pointer",
              }}
            >
              Tất cả ({prop.rooms.filter((r) => showArchived || !r.isArchived).length})
            </button>
            {distinctFloors.map((fl) => {
              const count = prop.rooms.filter((r) => (r.floor ?? 1) === fl && (showArchived || !r.isArchived)).length;
              return (
                <button
                  key={fl}
                  type="button"
                  onClick={() => onFloorChange(String(fl))}
                  style={{
                    padding: "3px 10px",
                    borderRadius: 14,
                    fontSize: "var(--text-xs)",
                    border: "none",
                    backgroundColor: currentFloor === String(fl) ? "var(--color-primary)" : "transparent",
                    color: currentFloor === String(fl) ? "#fff" : "var(--color-fg-2)",
                    fontWeight: currentFloor === String(fl) ? 600 : 400,
                    cursor: "pointer",
                  }}
                >
                  Tầng {fl} ({count})
                </button>
              );
            })}
          </div>

          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-xs)", color: "var(--color-fg-3)", cursor: "pointer" }}>
            <input type="checkbox" checked={showArchived} onChange={(e) => onShowArchivedChange(e.target.checked)} />
            <span>Hiện phòng đã lưu trữ</span>
          </label>
        </div>
      )}

      <div>
        {prop.rooms.length === 0 ? (
          <p style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--color-fg-3)", fontSize: "var(--text-sm)" }}>
            Nhà này chưa có phòng nào.{" "}
            <button
              type="button"
              style={{ background: "none", border: "none", color: "var(--color-primary)", cursor: "pointer", fontWeight: 600, fontSize: "inherit" }}
              onClick={() => onAddRoom(prop.id)}
            >
              Thêm phòng ngay
            </button>
          </p>
        ) : (
          <PropertyRoomsView
            property={prop}
            displayRooms={displayRooms}
            contracts={contracts}
            viewMode={viewMode}
            isOwner={isOwner}
            onEditRoom={onEditRoom}
            onEditListing={onEditListing}
            onToggleStatus={onToggleStatus}
            onToggleArchive={onToggleArchive}
            onDeleteRoom={onDeleteRoom}
          />
        )}
      </div>

      <div style={{ padding: "10px var(--space-3)", borderTop: "1px solid var(--color-border)", display: "flex", gap: 16, fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <CheckCircle size={11} weight="fill" style={{ color: "var(--color-success)" }} />
          {prop.rooms.filter((r) => r.status === "ready").length} sẵn sàng
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <Wrench size={11} weight="fill" style={{ color: "var(--color-warning)" }} />
          {prop.rooms.filter((r) => r.status === "maintenance").length} bảo trì
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <PencilSimple size={11} style={{ color: "var(--color-fg-3)" }} />
          {prop.rooms.length} tổng số phòng
        </span>
      </div>
    </motion.article>
  );
}
