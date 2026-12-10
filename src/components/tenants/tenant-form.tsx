"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  CalendarBlank,
  Check,
  FirstAid,
  IdentificationCard,
  Image as ImageIcon,
  MapPin,
  Phone,
  X,
} from "@phosphor-icons/react";
import type { TenantRow } from "../../modules/tenants/tenant.service";
import { validateVietnamesePhone } from "../../utils/form-validation";
import { CccdQrScanner } from "../applications/cccd-qr-scanner";

export type TenantFormData = {
  fullName: string;
  phone: string;
  nationalId: string;
  birthDate: string;
  hometown: string;
  vehicleNumber: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  idCardFrontUrl: string;
  idCardBackUrl: string;
};

export function TenantFormPanel({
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

export function TenantForm({
  initial,
  submitting,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial?: Partial<TenantRow>;
  submitting: boolean;
  onSubmit: (data: TenantFormData) => void;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [nationalId, setNationalId] = useState(initial?.nationalId ?? "");
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? "");
  const [hometown, setHometown] = useState(initial?.hometown ?? "");
  const [vehicleNumber, setVehicleNumber] = useState(initial?.vehicleNumber ?? "");
  const [emergencyContactName, setEmergencyContactName] = useState(initial?.emergencyContactName ?? "");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(initial?.emergencyContactPhone ?? "");
  const [idCardFrontUrl, setIdCardFrontUrl] = useState(initial?.idCardFrontUrl ?? "");
  const [idCardBackUrl, setIdCardBackUrl] = useState(initial?.idCardBackUrl ?? "");
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (phone) {
      const err = validateVietnamesePhone(phone);
      if (err) {
        setPhoneError(err);
        return;
      }
    }
    setPhoneError(null);
    onSubmit({
      fullName,
      phone,
      nationalId,
      birthDate,
      hometown,
      vehicleNumber,
      emergencyContactName,
      emergencyContactPhone,
      idCardFrontUrl,
      idCardBackUrl,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ marginBottom: "var(--space-2)" }}>
        <CccdQrScanner
          onScanned={(data) => {
            setFullName(data.fullName);
            setNationalId(data.nationalId);
            setBirthDate(data.birthDate);
            setHometown(data.permanentAddress);
          }}
        />
      </div>
      <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-primary)", marginBottom: "var(--space-2)" }}>
        1. Thông tin cá nhân cơ bản
      </h3>
      <div className="form-grid-4">
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="tenant-name">Họ và tên *</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <IdentificationCard size={15} />
            </span>
            <input id="tenant-name" type="text" className="form-control" style={{ paddingLeft: 34 }} placeholder="VD: Nguyễn Văn A" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoFocus />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="tenant-phone">Số điện thoại</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <Phone size={15} />
            </span>
            <input
              id="tenant-phone"
              type="tel"
              className="form-control"
              style={{ paddingLeft: 34 }}
              placeholder="VD: 0901.234.567"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (phoneError) setPhoneError(null);
              }}
            />
          </div>
          {phoneError && <div style={{ color: "var(--color-danger, #ef4444)", fontSize: 12, marginTop: 4 }}>{phoneError}</div>}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="tenant-national-id">Số CCCD / CMND</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <IdentificationCard size={15} />
            </span>
            <input id="tenant-national-id" type="text" className="form-control" style={{ paddingLeft: 34 }} placeholder="VD: 001201012345" value={nationalId} onChange={(e) => setNationalId(e.target.value)} />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="tenant-birth">Ngày sinh</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <CalendarBlank size={15} />
            </span>
            <input id="tenant-birth" type="date" className="form-control" style={{ paddingLeft: 34 }} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </div>
        </div>
      </div>

      <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-primary)", marginTop: "var(--space-3)", marginBottom: "var(--space-2)" }}>
        2. Thường trú (Khai báo tạm trú) &amp; Bãi đỗ xe
      </h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)" }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="tenant-hometown">Nơi thường trú / Quê quán (Khai báo tạm trú CA)</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <MapPin size={15} />
            </span>
            <input id="tenant-hometown" type="text" className="form-control" style={{ paddingLeft: 34 }} placeholder="VD: Xã Yên Phong, Huyện Yên Phong, Bắc Ninh" value={hometown} onChange={(e) => setHometown(e.target.value)} />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="tenant-vehicle">Biển số phương tiện (Xe máy / xe đạp điện)</label>
          <input id="tenant-vehicle" type="text" className="form-control" placeholder="VD: 29B1-123.45 / 99K1-8888" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} />
        </div>
      </div>

      <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-primary)", marginTop: "var(--space-3)", marginBottom: "var(--space-2)" }}>
        3. Liên hệ khẩn cấp (Người thân)
      </h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)" }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="emergency-name">Họ tên người thân khẩn cấp</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <FirstAid size={15} />
            </span>
            <input id="emergency-name" type="text" className="form-control" style={{ paddingLeft: 34 }} placeholder="VD: Bố - Nguyễn Văn B" value={emergencyContactName} onChange={(e) => setEmergencyContactName(e.target.value)} />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="emergency-phone">SĐT người thân khẩn cấp</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <Phone size={15} />
            </span>
            <input id="emergency-phone" type="tel" className="form-control" style={{ paddingLeft: 34 }} placeholder="VD: 0912.345.678" value={emergencyContactPhone} onChange={(e) => setEmergencyContactPhone(e.target.value)} />
          </div>
        </div>
      </div>

      <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-primary)", marginTop: "var(--space-3)", marginBottom: "var(--space-2)" }}>
        4. Ảnh căn cước công dân (CCCD 2 mặt)
      </h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)" }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="cccd-front">Ảnh mặt trước CCCD (URL)</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <ImageIcon size={15} />
            </span>
            <input id="cccd-front" type="url" className="form-control" style={{ paddingLeft: 34 }} placeholder="https://...cccd-mat-truoc.jpg" value={idCardFrontUrl} onChange={(e) => setIdCardFrontUrl(e.target.value)} />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="cccd-back">Ảnh mặt sau CCCD (URL)</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <ImageIcon size={15} />
            </span>
            <input id="cccd-back" type="url" className="form-control" style={{ paddingLeft: 34 }} placeholder="https://...cccd-mat-sau.jpg" value={idCardBackUrl} onChange={(e) => setIdCardBackUrl(e.target.value)} />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: "var(--space-3)" }}>
        <button type="button" className="btn-ghost" onClick={onCancel}>Hủy</button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Đang lưu..." : (
            <>
              <Check size={13} weight="bold" /> {submitLabel}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
