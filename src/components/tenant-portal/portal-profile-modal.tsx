"use client";

import type { ChangeEvent, FormEvent } from "react";
import { motion } from "motion/react";
import {
  FileText,
  IdentificationCard,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import type { TenantPortalData } from "../../modules/tenant-portal/tenant-portal.service";
import { CccdQrScanner } from "../applications/cccd-qr-scanner";

interface TenantProfileModalProps {
  stay: TenantPortalData["stay"];
  profileError: string | null;
  submitting: boolean;
  pFullName: string;
  setPFullName: (v: string) => void;
  pPhone: string;
  setPPhone: (v: string) => void;
  pCitizenId: string;
  setPCitizenId: (v: string) => void;
  pBirthDate: string;
  setPBirthDate: (v: string) => void;
  pHometown: string;
  setPHometown: (v: string) => void;
  pVehicleNumber: string;
  setPVehicleNumber: (v: string) => void;
  pEmergencyName: string;
  setPEmergencyName: (v: string) => void;
  pEmergencyPhone: string;
  setPEmergencyPhone: (v: string) => void;
  pIdCardFrontUrl: string;
  setPIdCardFrontUrl: (v: string) => void;
  pIdCardBackUrl: string;
  setPIdCardBackUrl: (v: string) => void;
  onUploadFront: (e: ChangeEvent<HTMLInputElement>) => void;
  onUploadBack: (e: ChangeEvent<HTMLInputElement>) => void;
  onOpenCt01: () => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function TenantProfileModal(props: TenantProfileModalProps) {
  const {
    stay,
    profileError,
    submitting,
    pFullName, setPFullName,
    pPhone, setPPhone,
    pCitizenId, setPCitizenId,
    pBirthDate, setPBirthDate,
    pHometown, setPHometown,
    pVehicleNumber, setPVehicleNumber,
    pEmergencyName, setPEmergencyName,
    pEmergencyPhone, setPEmergencyPhone,
    pIdCardFrontUrl, setPIdCardFrontUrl,
    pIdCardBackUrl, setPIdCardBackUrl,
    onUploadFront,
    onUploadBack,
    onOpenCt01,
    onSubmit,
    onClose,
  } = props;

  return (
    <motion.div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 110,
        padding: 16,
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <motion.div
        className="card"
        style={{ maxWidth: 580, width: "100%", maxHeight: "90vh", overflowY: "auto", padding: "24px 28px", boxSizing: "border-box" }}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
          <div>
            <h2 id="profile-modal-title" style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <IdentificationCard size={20} color="var(--color-primary)" weight="fill" />
              Hồ sơ cá nhân &amp; Khai báo tạm trú
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "4px 0 0" }}>
              Cung cấp số CCCD, ảnh chụp 2 mặt, thường trú và biển số xe để Ban quản lý làm thủ tục tạm trú CT01 và cấp thẻ xe.
            </p>
          </div>
          <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
            <X size={14} />
          </button>
        </div>

        {stay && (
          <div style={{
            background: "rgba(37,99,235,0.06)",
            border: "1px solid rgba(37,99,235,0.18)",
            borderRadius: "var(--radius-md)",
            padding: "10px 14px",
            fontSize: "var(--text-xs)",
            lineHeight: 1.5,
            marginBottom: 12,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}>
            <div>
              <strong>Nơi đăng ký tạm trú:</strong> Phòng {stay.roomNumber} — {stay.propertyName}
              <div className="text-muted" style={{ fontSize: 11, marginTop: 2 }}>
                {stay.propertyAddress || "Theo thông tin cơ sở nhà trọ"}
              </div>
            </div>
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4, background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
              onClick={onOpenCt01}
              title="Xem tờ khai tạm trú CT01"
            >
              <FileText size={13} color="var(--color-primary)" /> Mẫu CT01
            </button>
          </div>
        )}

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
          <CccdQrScanner
            onScanned={(data) => {
              setPFullName(data.fullName);
              setPCitizenId(data.nationalId);
              setPBirthDate(data.birthDate);
              setPHometown(data.permanentAddress);
            }}
          />
          {profileError && (
            <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid #ef4444", color: "#dc2626", padding: "8px 12px", borderRadius: "var(--radius-md)", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 6 }}>
              <WarningCircle size={14} weight="bold" /> <span>{profileError}</span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
            <div>
              <label className="field-label" htmlFor="pFullName">Họ và tên *</label>
              <input id="pFullName" type="text" required disabled={submitting} className="input-field" value={pFullName} onChange={(e) => setPFullName(e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="pPhone">Số điện thoại *</label>
              <input id="pPhone" type="tel" required placeholder="VD: 0912.345.678" disabled={submitting} className="input-field" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
            <div>
              <label className="field-label" htmlFor="pCitizenId">Số CCCD / CMND *</label>
              <input id="pCitizenId" type="text" disabled={submitting} className="input-field" placeholder="VD: 001201012345" value={pCitizenId} onChange={(e) => setPCitizenId(e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="pBirthDate">Ngày sinh</label>
              <input id="pBirthDate" type="date" disabled={submitting} className="input-field" value={pBirthDate} onChange={(e) => setPBirthDate(e.target.value)} />
            </div>
          </div>

          <div style={{ borderTop: "1px dashed var(--color-border)", paddingTop: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--color-fg-3)", textTransform: "uppercase", marginBottom: 8 }}>
              Ảnh chụp CCCD (Mặt trước &amp; Mặt sau)
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
              {[
                { label: "Mặt trước CCCD", url: pIdCardFrontUrl, clear: () => setPIdCardFrontUrl(""), upload: onUploadFront, uploadText: "Tải ảnh mặt trước" },
                { label: "Mặt sau CCCD", url: pIdCardBackUrl, clear: () => setPIdCardBackUrl(""), upload: onUploadBack, uploadText: "Tải ảnh mặt sau" },
              ].map((side) => (
                <div key={side.label}>
                  <span className="field-label" style={{ display: "block", marginBottom: 4 }}>{side.label}</span>
                  {side.url ? (
                    <div style={{ position: "relative", borderRadius: 8, overflow: "hidden", border: "1px solid var(--color-border)", height: 110 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={side.url} alt={side.label} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                      <button type="button" className="btn-ghost" onClick={side.clear} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.65)", color: "#fff", padding: "3px 8px", borderRadius: 4, fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                        <Trash size={12} /> Xóa
                      </button>
                    </div>
                  ) : (
                    <label style={{ border: "1px dashed var(--color-border)", borderRadius: 8, padding: "16px 10px", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", background: "var(--color-surface)" }}>
                      <UploadSimple size={20} color="var(--color-primary)" />
                      <span style={{ fontSize: 11, color: "var(--color-fg-2)" }}>{side.uploadText}</span>
                      <span style={{ fontSize: 10, color: "var(--color-fg-3)" }}>PNG, JPG tối đa 5MB</span>
                      <input type="file" accept="image/*" style={{ display: "none" }} disabled={submitting} onChange={side.upload} />
                    </label>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
            <div>
              <label className="field-label" htmlFor="pHometown">Nơi thường trú / Quê quán (Khai báo tạm trú)</label>
              <input id="pHometown" type="text" disabled={submitting} className="input-field" placeholder="VD: Xã ..., Huyện ..., Tỉnh ..." value={pHometown} onChange={(e) => setPHometown(e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="pVehicleNumber">Biển số xe máy (Đăng ký gửi xe)</label>
              <input id="pVehicleNumber" type="text" disabled={submitting} className="input-field" placeholder="VD: 29A-12345" value={pVehicleNumber} onChange={(e) => setPVehicleNumber(e.target.value)} />
            </div>
          </div>

          <div style={{ borderTop: "1px dashed var(--color-border)", paddingTop: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--color-fg-3)", textTransform: "uppercase", marginBottom: 8 }}>
              Người liên hệ khẩn cấp (Người thân)
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
              <div>
                <label className="field-label" htmlFor="pEmergencyName">Tên người thân</label>
                <input id="pEmergencyName" type="text" disabled={submitting} className="input-field" placeholder="VD: Bố / Mẹ / Anh" value={pEmergencyName} onChange={(e) => setPEmergencyName(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="pEmergencyPhone">SĐT người thân</label>
                <input id="pEmergencyPhone" type="tel" disabled={submitting} className="input-field" placeholder="VD: 0988.776.655" value={pEmergencyPhone} onChange={(e) => setPEmergencyPhone(e.target.value)} />
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "space-between", alignItems: "center", marginTop: 12, flexWrap: "wrap" }}>
            <button type="button" className="btn-ghost" style={{ fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 5 }} onClick={onOpenCt01} title="Xem & In tờ khai CT01 phục vụ công an">
              <FileText size={14} color="var(--color-primary)" /> Xem tờ khai CT01
            </button>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>Hủy</button>
              <button type="submit" className="btn-primary" disabled={submitting || !pFullName.trim()}>
                {submitting ? "Đang lưu..." : "Lưu thông tin"}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
