"use client";

import type { FormEvent } from "react";
import { motion } from "motion/react";
import { X } from "@phosphor-icons/react";
import type {
  MaintenanceCategory,
  MaintenancePriority,
} from "../../modules/maintenance/maintenance.service";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";

type MaintenanceCreatePanelProps = {
  properties: PropertyRow[];
  rooms: RoomRow[];
  cPropertyId: string;
  cRoomId: string;
  cTitle: string;
  cCategory: MaintenanceCategory;
  cPriority: MaintenancePriority;
  cDescription: string;
  cPhotoUrl: string;
  submittingCreate: boolean;
  onPropertyChange: (propertyId: string) => void;
  onRoomChange: (roomId: string) => void;
  onTitleChange: (title: string) => void;
  onCategoryChange: (cat: MaintenanceCategory) => void;
  onPriorityChange: (prio: MaintenancePriority) => void;
  onDescriptionChange: (desc: string) => void;
  onPhotoUrlChange: (url: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
};

export function MaintenanceCreatePanel({
  properties,
  rooms,
  cPropertyId,
  cRoomId,
  cTitle,
  cCategory,
  cPriority,
  cDescription,
  cPhotoUrl,
  submittingCreate,
  onPropertyChange,
  onRoomChange,
  onTitleChange,
  onCategoryChange,
  onPriorityChange,
  onDescriptionChange,
  onPhotoUrlChange,
  onSubmit,
  onClose,
}: MaintenanceCreatePanelProps) {
  return (
    <motion.div
      className="panel"
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      style={{ marginBottom: "var(--space-3)" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--space-2)" }}>
        <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 600 }}>Tạo phiếu yêu cầu sửa chữa</h2>
        <button type="button" className="btn-ghost" style={{ padding: "5px 10px" }} onClick={onClose}>
          <X size={14} />
        </button>
      </div>

      <form onSubmit={onSubmit}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="mnt-prop">Nhà trọ *</label>
            <select
              id="mnt-prop"
              className="form-control"
              value={cPropertyId}
              onChange={(e) => onPropertyChange(e.target.value)}
              required
            >
              <option value="">-- Chọn nhà trọ --</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="mnt-room">Phòng xảy ra sự cố *</label>
            <select
              id="mnt-room"
              className="form-control"
              value={cRoomId}
              onChange={(e) => onRoomChange(e.target.value)}
              required
              disabled={!cPropertyId}
            >
              <option value="">-- Chọn phòng --</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Phòng {r.roomNumber}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="mnt-title">Tiêu đề sự cố *</label>
            <input
              id="mnt-title"
              type="text"
              className="form-control"
              placeholder="VD: Rò rỉ vòi sen, Hỏng aptomat..."
              value={cTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="mnt-cat">Phân loại</label>
            <select
              id="mnt-cat"
              className="form-control"
              value={cCategory}
              onChange={(e) => onCategoryChange(e.target.value as MaintenanceCategory)}
            >
              <option value="plumbing">Nước &amp; Vệ sinh</option>
              <option value="electrical">Điện sinh hoạt</option>
              <option value="appliance">Thiết bị gia dụng</option>
              <option value="internet">Mạng WiFi</option>
              <option value="structural">Cửa / Tường / Nhà</option>
              <option value="other">Khác</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="mnt-prio">Mức ưu tiên</label>
            <select
              id="mnt-prio"
              className="form-control"
              value={cPriority}
              onChange={(e) => onPriorityChange(e.target.value as MaintenancePriority)}
            >
              <option value="low">Thấp</option>
              <option value="medium">Trung bình</option>
              <option value="high">Ưu tiên cao</option>
              <option value="urgent">Khẩn cấp</option>
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: "var(--space-2)" }}>
          <label htmlFor="mnt-desc">Mô tả chi tiết sự cố *</label>
          <textarea
            id="mnt-desc"
            className="form-control"
            rows={3}
            placeholder="Mô tả cụ thể vị trí, hiện tượng hỏng hóc..."
            value={cDescription}
            onChange={(e) => onDescriptionChange(e.target.value)}
            required
          />
        </div>

        <div className="form-group" style={{ marginBottom: "var(--space-2)" }}>
          <label htmlFor="mnt-photo">Link ảnh hiện trường / sự cố (nếu có)</label>
          <input
            id="mnt-photo"
            type="url"
            className="form-control"
            placeholder="https://images.unsplash.com/... hoặc link ảnh"
            value={cPhotoUrl}
            onChange={(e) => onPhotoUrlChange(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn-primary" disabled={submittingCreate}>
            {submittingCreate ? "Đang gửi..." : "Tạo yêu cầu"}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
