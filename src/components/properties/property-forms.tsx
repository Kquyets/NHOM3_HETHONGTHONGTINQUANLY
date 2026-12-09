"use client";

import type { FormEvent } from "react";
import { motion } from "motion/react";
import { Buildings, CreditCard, Door, MapPin, Plus, X } from "@phosphor-icons/react";
import { COMMON_FURNITURE_ITEMS } from "./room-edit-modal";
import { VIETNAMESE_BANKS } from "../../utils/vietqr";
import type { PropertyRow } from "../../modules/properties/property.service";

export function PropertySlidePanel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      className="panel"
      initial={{ opacity: 0, y: -16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.98 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      style={{ marginBottom: "var(--space-3)" }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--space-2)" }}>
        <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 600, fontFamily: "var(--font-display)" }}>
          {title}
        </h2>
        <button type="button" className="btn-ghost" style={{ padding: "5px 10px" }} onClick={onClose} aria-label="Đóng">
          <X size={14} />
        </button>
      </div>
      {children}
    </motion.div>
  );
}

type AddPropertyPanelProps = {
  propName: string;
  propAddress: string;
  propBankCode: string;
  propBankAccount: string;
  propAccountHolder: string;
  submitting: boolean;
  onPropNameChange: (v: string) => void;
  onPropAddressChange: (v: string) => void;
  onBankCodeChange: (v: string) => void;
  onBankAccountChange: (v: string) => void;
  onAccountHolderChange: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
};

export function AddPropertyPanel({
  propName,
  propAddress,
  propBankCode,
  propBankAccount,
  propAccountHolder,
  submitting,
  onPropNameChange,
  onPropAddressChange,
  onBankCodeChange,
  onBankAccountChange,
  onAccountHolderChange,
  onSubmit,
  onClose,
}: AddPropertyPanelProps) {
  return (
    <PropertySlidePanel title="Thêm nhà trọ mới" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="prop-name">Tên nhà trọ *</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
                <Buildings size={15} />
              </span>
              <input
                id="prop-name"
                type="text"
                className="form-control"
                style={{ paddingLeft: 34 }}
                placeholder="VD: Nhà trọ Xanh, Khu trọ Bách Khoa..."
                value={propName}
                onChange={(e) => onPropNameChange(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="prop-address">Địa chỉ</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
                <MapPin size={15} />
              </span>
              <input
                id="prop-address"
                type="text"
                className="form-control"
                style={{ paddingLeft: 34 }}
                placeholder="VD: 123 Đường Cầu Giấy, Hà Nội"
                value={propAddress}
                onChange={(e) => onPropAddressChange(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div style={{ marginTop: "var(--space-2)", borderTop: "1px dashed var(--color-border)", paddingTop: "var(--space-2)" }}>
          <span style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-primary)", display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <CreditCard size={14} /> Tài khoản nhận tiền (Tự động sinh mã VietQR trên hóa đơn)
          </span>
          <div className="form-grid-3">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="prop-bank-code">Ngân hàng</label>
              <select id="prop-bank-code" className="form-control" value={propBankCode} onChange={(e) => onBankCodeChange(e.target.value)}>
                <option value="">-- Chọn ngân hàng --</option>
                {VIETNAMESE_BANKS.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.shortName} ({b.name})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="prop-bank-account">Số tài khoản</label>
              <input id="prop-bank-account" type="text" className="form-control" placeholder="VD: 0987654321" value={propBankAccount} onChange={(e) => onBankAccountChange(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="prop-account-holder">Tên chủ tài khoản</label>
              <input id="prop-account-holder" type="text" className="form-control" placeholder="VD: NGUYEN VAN A" value={propAccountHolder} onChange={(e) => onAccountHolderChange(e.target.value)} />
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: "var(--space-2)" }}>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Đang lưu..." : (
              <>
                <Plus size={13} weight="bold" /> Lưu nhà trọ
              </>
            )}
          </button>
        </div>
      </form>
    </PropertySlidePanel>
  );
}

type BankSettingsPanelProps = {
  property: PropertyRow;
  bankCode: string;
  bankAccount: string;
  accountHolder: string;
  submitting: boolean;
  onBankCodeChange: (v: string) => void;
  onBankAccountChange: (v: string) => void;
  onAccountHolderChange: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
};

export function BankSettingsPanel({
  property,
  bankCode,
  bankAccount,
  accountHolder,
  submitting,
  onBankCodeChange,
  onBankAccountChange,
  onAccountHolderChange,
  onSubmit,
  onClose,
}: BankSettingsPanelProps) {
  return (
    <PropertySlidePanel title={`Cài đặt tài khoản nhận tiền — ${property.name}`} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <p className="text-muted" style={{ fontSize: "var(--text-xs)", marginBottom: "var(--space-2)" }}>
          Tài khoản ngân hàng dùng để tự động tạo mã VietQR chuẩn NAPAS 247 khi xuất hóa đơn thu tiền cho khách thuê.
        </p>
        <div className="form-grid-3">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="edit-bank-code">Ngân hàng</label>
            <select id="edit-bank-code" className="form-control" value={bankCode} onChange={(e) => onBankCodeChange(e.target.value)}>
              <option value="">-- Chọn ngân hàng --</option>
              {VIETNAMESE_BANKS.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.shortName} ({b.name})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="edit-bank-account">Số tài khoản</label>
            <input id="edit-bank-account" type="text" className="form-control" placeholder="VD: 0987654321" value={bankAccount} onChange={(e) => onBankAccountChange(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="edit-account-holder">Tên chủ tài khoản</label>
            <input id="edit-account-holder" type="text" className="form-control" placeholder="VD: NGUYEN VAN A" value={accountHolder} onChange={(e) => onAccountHolderChange(e.target.value)} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: "var(--space-2)" }}>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Đang lưu..." : "Lưu tài khoản"}
          </button>
        </div>
      </form>
    </PropertySlidePanel>
  );
}

type AddRoomPanelProps = {
  propertyName: string;
  roomNumber: string;
  roomRent: string;
  roomArea: string;
  roomFloor: string;
  roomMaxOccupants: string;
  selectedFurniture: string[];
  submitting: boolean;
  onRoomNumberChange: (v: string) => void;
  onRoomRentChange: (v: string) => void;
  onRoomAreaChange: (v: string) => void;
  onRoomFloorChange: (v: string) => void;
  onRoomMaxOccupantsChange: (v: string) => void;
  onToggleFurniture: (item: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
};

export function AddRoomPanel({
  propertyName,
  roomNumber,
  roomRent,
  roomArea,
  roomFloor,
  roomMaxOccupants,
  selectedFurniture,
  submitting,
  onRoomNumberChange,
  onRoomRentChange,
  onRoomAreaChange,
  onRoomFloorChange,
  onRoomMaxOccupantsChange,
  onToggleFurniture,
  onSubmit,
  onClose,
}: AddRoomPanelProps) {
  return (
    <PropertySlidePanel title={`Thêm phòng — ${propertyName}`} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div className="form-grid-3">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="room-num">Số phòng *</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
                <Door size={15} />
              </span>
              <input id="room-num" type="text" className="form-control" style={{ paddingLeft: 34 }} placeholder="VD: 101, P.202..." value={roomNumber} onChange={(e) => onRoomNumberChange(e.target.value)} required autoFocus />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="room-rent">Giá thuê / tháng (VND) *</label>
            <input id="room-rent" type="number" className="form-control" placeholder="VD: 2.500.000đ" min="0" step="10000" value={roomRent} onChange={(e) => onRoomRentChange(e.target.value)} required />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="room-area">Diện tích (m²)</label>
            <input id="room-area" type="number" className="form-control" placeholder="VD: 25" min="1" step="0.5" value={roomArea} onChange={(e) => onRoomAreaChange(e.target.value)} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="room-floor">Tầng / Lầu</label>
            <input id="room-floor" type="number" className="form-control" placeholder="1" min="0" max="100" value={roomFloor} onChange={(e) => onRoomFloorChange(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="room-occupants">Số người ở tối đa</label>
            <input id="room-occupants" type="number" className="form-control" placeholder="2" min="1" max="30" value={roomMaxOccupants} onChange={(e) => onRoomMaxOccupantsChange(e.target.value)} />
          </div>
        </div>

        <div style={{ marginTop: "var(--space-2)" }}>
          <label style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", display: "block", marginBottom: 6 }}>
            Kiểm kê tiện nghi / nội thất ban đầu
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {COMMON_FURNITURE_ITEMS.slice(0, 10).map((item) => {
              const active = selectedFurniture.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onToggleFurniture(item)}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 16,
                    fontSize: "var(--text-xs)",
                    border: active ? "1px solid var(--color-primary)" : "1px solid var(--color-border)",
                    backgroundColor: active ? "rgba(37, 99, 235, 0.08)" : "var(--color-bg-subtle)",
                    color: active ? "var(--color-primary)" : "var(--color-fg-3)",
                    cursor: "pointer",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {active ? "✓ " : "+ "}
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: "var(--space-2)" }}>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Đang thêm..." : (
              <>
                <Plus size={13} weight="bold" /> Thêm phòng
              </>
            )}
          </button>
        </div>
      </form>
    </PropertySlidePanel>
  );
}
