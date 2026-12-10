"use client";

import {
  Archive,
  CheckCircle,
  Door,
  Megaphone,
  PencilSimple,
  Trash,
  User,
  UsersThree,
  Wrench,
} from "@phosphor-icons/react";
import { money } from "../../utils/format";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";

export type PropertyWithRooms = PropertyRow & {
  rooms: RoomRow[];
};

type PropertyRoomsViewProps = {
  property: PropertyWithRooms;
  displayRooms: RoomRow[];
  contracts: ContractRow[];
  viewMode: "grid" | "table";
  isOwner: boolean;
  onEditRoom: (room: RoomRow, prop: PropertyWithRooms) => void;
  onEditListing: (room: RoomRow, prop: PropertyWithRooms) => void;
  onToggleStatus: (propertyId: string, roomId: string, status: "ready" | "maintenance") => void;
  onToggleArchive: (room: RoomRow) => void;
  onDeleteRoom: (propertyId: string, roomId: string, roomNumber: string) => void;
};

export function PropertyRoomsView({
  property,
  displayRooms,
  contracts,
  viewMode,
  isOwner,
  onEditRoom,
  onEditListing,
  onToggleStatus,
  onToggleArchive,
  onDeleteRoom,
}: PropertyRoomsViewProps) {
  if (displayRooms.length === 0) {
    return (
      <p style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--color-fg-3)", fontSize: "var(--text-sm)" }}>
        Không có phòng nào phù hợp bộ lọc tầng hoặc lưu trữ.
      </p>
    );
  }

  if (viewMode === "grid") {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12, padding: "var(--space-3)" }}>
        {displayRooms.map((room) => {
          const activeContract = contracts.find((c) => c.roomId === room.id && c.status === "active");
          const isOccupied = Boolean(activeContract);
          const borderColor = room.isArchived
            ? "var(--color-border)"
            : room.status === "maintenance"
              ? "#f97316"
              : isOccupied
                ? "#16a34a"
                : "var(--color-border)";
          const bgTint = room.isArchived
            ? "var(--color-bg-subtle)"
            : room.status === "maintenance"
              ? "rgba(249, 115, 22, 0.05)"
              : isOccupied
                ? "rgba(22, 163, 74, 0.05)"
                : "var(--color-bg-panel, #ffffff)";

          return (
            <div
              key={room.id}
              style={{
                border: `1.5px solid ${borderColor}`,
                borderRadius: 10,
                backgroundColor: bgTint,
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                opacity: room.isArchived ? 0.7 : 1,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "var(--text-base)", display: "flex", alignItems: "center", gap: 6 }}>
                    <Door size={16} style={{ color: "var(--color-primary)" }} />
                    <span>Phòng {room.roomNumber}</span>
                  </div>
                  <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
                    Tầng {room.floor ?? 1} {room.areaM2 ? `• ${room.areaM2} m²` : ""}
                  </div>
                </div>
                <div>
                  {room.isArchived ? (
                    <span className="badge warning" style={{ fontSize: "10px", padding: "2px 6px" }}>Lưu trữ</span>
                  ) : room.status === "maintenance" ? (
                    <span className="badge maintenance" style={{ fontSize: "10px", padding: "2px 6px" }}>Bảo trì</span>
                  ) : isOccupied ? (
                    <span className="badge ready" style={{ fontSize: "10px", padding: "2px 6px" }}>Đang ở</span>
                  ) : (
                    <span className="badge neutral" style={{ fontSize: "10px", padding: "2px 6px" }}>Trống</span>
                  )}
                </div>
              </div>

              <div style={{ padding: "8px 10px", borderRadius: 6, backgroundColor: "var(--color-bg-subtle)", fontSize: "var(--text-xs)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "var(--color-fg-3)" }}>Giá thuê:</span>
                  <span style={{ fontWeight: 600, fontFamily: "var(--font-mono)", color: "var(--color-fg-1)" }}>
                    {money.format(room.monthlyRent)}/tháng
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ color: "var(--color-fg-3)" }}>Khách:</span>
                  <span style={{ fontWeight: 500, color: isOccupied ? "var(--color-primary)" : "var(--color-fg-3)" }}>
                    {isOccupied ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <User size={12} weight="bold" />
                        {activeContract?.tenants[0]?.fullName || "Hợp đồng hiệu lực"}
                      </span>
                    ) : (
                      "Chưa có khách"
                    )}
                  </span>
                </div>
              </div>

              {room.furnitureList && room.furnitureList.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, maxHeight: 42, overflow: "hidden" }}>
                  {room.furnitureList.slice(0, 3).map((item) => (
                    <span key={item} style={{ fontSize: "10px", padding: "1px 5px", borderRadius: 4, backgroundColor: "var(--color-bg-subtle)", border: "1px solid var(--color-border)", color: "var(--color-fg-2)" }}>
                      {item}
                    </span>
                  ))}
                  {room.furnitureList.length > 3 && (
                    <span style={{ fontSize: "10px", color: "var(--color-fg-3)", alignSelf: "center" }}>
                      +{room.furnitureList.length - 3}
                    </span>
                  )}
                </div>
              )}

              <div style={{ display: "flex", gap: 6, marginTop: "auto", paddingTop: 8, borderTop: "1px solid var(--color-border)", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 4 }}>
                  <button type="button" className="btn-secondary" style={{ padding: "3px 8px", fontSize: "11px", gap: 3 }} onClick={() => onEditRoom(room, property)} title="Kiểm kê nội thất & Sửa">
                    <PencilSimple size={11} /> Sửa
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: "3px 6px", fontSize: "11px", color: room.isPublicListed ? "var(--color-success)" : "var(--color-fg-3)" }}
                    onClick={() => onEditListing(room, property)}
                    title={room.isPublicListed ? "Đang đăng tin công khai (bấm để sửa)" : "Đăng tin công khai"}
                  >
                    <Megaphone size={12} weight={room.isPublicListed ? "fill" : "regular"} />
                  </button>
                  <button type="button" className="btn-ghost" style={{ padding: "3px 6px", fontSize: "11px" }} onClick={() => onToggleStatus(property.id, room.id, room.status)} title={room.status === "ready" ? "Chuyển sang bảo trì" : "Chuyển sang sẵn sàng"}>
                    <Wrench size={12} />
                  </button>
                  <button type="button" className="btn-ghost" style={{ padding: "3px 6px", fontSize: "11px", color: room.isArchived ? "var(--color-primary)" : "var(--color-fg-3)" }} onClick={() => onToggleArchive(room)} title={room.isArchived ? "Khôi phục" : "Lưu trữ"}>
                    <Archive size={12} />
                  </button>
                </div>
                {isOwner && (
                  <button type="button" className="btn-ghost" style={{ padding: "3px 6px", fontSize: "11px", color: "var(--color-danger)" }} onClick={() => onDeleteRoom(property.id, room.id, room.roomNumber)} title="Xóa phòng">
                    <Trash size={12} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="data-table">
        <thead>
          <tr>
            <th>Phòng / Tầng</th>
            <th>Diện tích</th>
            <th>Giá thuê</th>
            <th>Khách thuê</th>
            <th>Trạng thái</th>
            <th>Tiện nghi / Nội thất</th>
            <th style={{ textAlign: "right" }}>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {displayRooms.map((room) => {
            const activeContract = contracts.find((c) => c.roomId === room.id && c.status === "active");
            const isOccupied = Boolean(activeContract);

            return (
              <tr key={room.id} style={{ opacity: room.isArchived ? 0.65 : 1 }}>
                <td>
                  <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                      <Door size={14} style={{ color: "var(--color-fg-3)" }} />
                      Phòng {room.roomNumber}
                      {room.isArchived && (
                        <span className="badge warning" style={{ fontSize: "10px", padding: "1px 5px", display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <Archive size={10} /> Đã lưu trữ
                        </span>
                      )}
                    </span>
                    <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                      <span className="badge neutral" style={{ fontSize: "10px", padding: "1px 6px" }}>Tầng {room.floor ?? 1}</span>
                      <span className="badge neutral" style={{ fontSize: "10px", padding: "1px 6px", display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <UsersThree size={10} /> {room.maxOccupants ?? 2} ng
                      </span>
                    </div>
                  </div>
                </td>
                <td className="text-muted">{room.areaM2 ? `${room.areaM2} m²` : "—"}</td>
                <td style={{ fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)", fontSize: "var(--text-sm)", fontWeight: 500 }}>
                  {money.format(room.monthlyRent)}
                </td>
                <td>
                  {isOccupied ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <User size={13} weight="bold" style={{ color: "var(--color-primary)" }} />
                      <span style={{ fontWeight: 600, fontSize: "var(--text-sm)", color: "var(--color-fg-1)" }}>
                        {activeContract?.tenants[0]?.fullName || "Hợp đồng hiệu lực"}
                      </span>
                    </div>
                  ) : (
                    <span className="text-muted" style={{ fontSize: "var(--text-xs)", fontStyle: "italic" }}>Trống</span>
                  )}
                </td>
                <td>
                  {room.isArchived ? (
                    <span className="badge warning" style={{ fontSize: "11px" }}>Đã lưu trữ</span>
                  ) : room.status === "maintenance" ? (
                    <button type="button" className="badge maintenance" style={{ border: "none", cursor: "pointer" }} onClick={() => onToggleStatus(property.id, room.id, room.status)}>
                      <Wrench size={10} weight="fill" /> Bảo trì
                    </button>
                  ) : isOccupied ? (
                    <span className="badge ready" style={{ fontSize: "11px" }}>
                      <CheckCircle size={10} weight="fill" /> Đang ở
                    </span>
                  ) : (
                    <button type="button" className="badge neutral" style={{ border: "none", cursor: "pointer" }} onClick={() => onToggleStatus(property.id, room.id, room.status)}>
                      Đang trống
                    </button>
                  )}
                </td>
                <td>
                  {room.furnitureList && room.furnitureList.length > 0 ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 3, maxWidth: 220 }}>
                      {room.furnitureList.slice(0, 3).map((item) => (
                        <span key={item} style={{ fontSize: "10px", padding: "1px 6px", borderRadius: 4, backgroundColor: "var(--color-bg-subtle)", border: "1px solid var(--color-border)", color: "var(--color-fg-2)", whiteSpace: "nowrap" }}>
                          {item}
                        </span>
                      ))}
                      {room.furnitureList.length > 3 && (
                        <span style={{ fontSize: "10px", color: "var(--color-fg-3)", alignSelf: "center" }}>+{room.furnitureList.length - 3}</span>
                      )}
                    </div>
                  ) : (
                    <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Chưa kiểm kê</span>
                  )}
                </td>
                <td style={{ textAlign: "right" }}>
                  <div style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                    <button type="button" className="btn-secondary" style={{ padding: "4px 8px", fontSize: "var(--text-xs)", gap: 4 }} onClick={() => onEditRoom(room, property)}>
                      <PencilSimple size={12} /> Kiểm kê
                    </button>
                    <button type="button" className="btn-ghost" style={{ padding: "4px 6px", fontSize: "var(--text-xs)", color: room.isPublicListed ? "var(--color-success)" : "var(--color-fg-3)" }} onClick={() => onEditListing(room, property)}>
                      <Megaphone size={13} weight={room.isPublicListed ? "fill" : "regular"} />
                    </button>
                    <button type="button" className="btn-ghost" style={{ padding: "4px 6px", fontSize: "var(--text-xs)", color: room.isArchived ? "var(--color-primary)" : "var(--color-fg-3)" }} onClick={() => onToggleArchive(room)}>
                      <Archive size={13} weight={room.isArchived ? "fill" : "regular"} />
                    </button>
                    {isOwner && (
                      <button type="button" className="btn-ghost" style={{ padding: "4px 6px", fontSize: "var(--text-xs)", color: "var(--color-danger)" }} onClick={() => onDeleteRoom(property.id, room.id, room.roomNumber)}>
                        <Trash size={13} />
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
  );
}
