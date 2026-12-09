"use client";

import { useState, type FormEvent } from "react";
import { FilePlus, LockKey } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { ParsedCccdQrData } from "../../utils/cccd-qr";
import { CccdQrScanner } from "./cccd-qr-scanner";

interface RentalApplicationFormProps {
  roomId: string;
  propertyName: string;
  roomNumber: string;
}

export function RentalApplicationForm({
  roomId,
  propertyName,
  roomNumber,
}: RentalApplicationFormProps) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");
  const [desiredMoveInDate, setDesiredMoveInDate] = useState(
    new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [occupantsCount, setOccupantsCount] = useState(1);
  const [notes, setNotes] = useState("");
  const [qrScanned, setQrScanned] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleQrScanned = (data: ParsedCccdQrData) => {
    setFullName(data.fullName);
    setNationalId(data.nationalId);
    setBirthDate(data.birthDate);
    setPermanentAddress(data.permanentAddress);
    setQrScanned(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setErrorMsg(null);
      setSuccessMsg(null);
      await apiClient("/api/applications", {
        method: "POST",
        body: JSON.stringify({
          roomId,
          fullName,
          phone,
          email: email || null,
          nationalId: nationalId || null,
          birthDate: birthDate || null,
          permanentAddress: permanentAddress || null,
          desiredMoveInDate,
          occupantsCount,
          notes: notes || null,
          qrScanned,
        }),
      });
      setSuccessMsg(
        `Đã gửi đơn đăng ký thuê Phòng ${roomNumber} (${propertyName}) thành công! Khi chủ nhà duyệt, hợp đồng sẽ được tạo trực tiếp từ hồ sơ này.`,
      );
      setFullName("");
      setPhone("");
      setEmail("");
      setNationalId("");
      setBirthDate("");
      setPermanentAddress("");
      setNotes("");
      setQrScanned(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gửi đơn đăng ký thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="apply-rental" className="card" style={{ padding: 18 }}>
      <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: "0 0 6px", display: "flex", alignItems: "center", gap: 8 }}>
        <FilePlus size={20} style={{ color: "var(--color-primary)" }} />
        Đơn đăng ký thuê phòng trực tuyến
      </h2>
      <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "0 0 12px" }}>
        Quét mã QR trên CCCD gắn chip để tự động điền thông tin. Số CCCD được mã hóa AES-256 bảo vệ.
      </p>

      {successMsg && (
        <div style={{ padding: "10px 12px", borderRadius: 8, background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)", color: "#047857", fontSize: "var(--text-xs)", marginBottom: 10 }}>
          {successMsg}
        </div>
      )}
      {errorMsg && <div className="alert-error" role="alert" style={{ marginBottom: 10, fontSize: "var(--text-xs)" }}>{errorMsg}</div>}

      <div style={{ marginBottom: 12 }}>
        <CccdQrScanner onScanned={handleQrScanned} />
      </div>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div>
            <label className="field-label" htmlFor="app-name">Họ và tên *</label>
            <input id="app-name" type="text" required className="input-field" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="app-phone">Số điện thoại *</label>
            <input id="app-phone" type="tel" required className="input-field" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div>
            <label className="field-label" htmlFor="app-cccd">Số CCCD</label>
            <input id="app-cccd" type="text" className="input-field" placeholder="12 chữ số" value={nationalId} onChange={(e) => setNationalId(e.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="app-dob">Ngày sinh</label>
            <input id="app-dob" type="date" className="input-field" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="app-addr">Địa chỉ thường trú (theo CCCD)</label>
          <input id="app-addr" type="text" className="input-field" value={permanentAddress} onChange={(e) => setPermanentAddress(e.target.value)} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div>
            <label className="field-label" htmlFor="app-movein">Ngày dự kiến dọn vào *</label>
            <input id="app-movein" type="date" required className="input-field" value={desiredMoveInDate} onChange={(e) => setDesiredMoveInDate(e.target.value)} />
          </div>
          <div>
            <label className="field-label" htmlFor="app-occ">Số người ở</label>
            <input id="app-occ" type="number" min={1} max={10} className="input-field" value={occupantsCount} onChange={(e) => setOccupantsCount(Number(e.target.value))} />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="app-email">Email liên hệ</label>
          <input id="app-email" type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        <div>
          <label className="field-label" htmlFor="app-notes">Ghi chú</label>
          <textarea id="app-notes" rows={2} className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <div style={{ fontSize: 11, color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 4 }}>
          <LockKey size={12} /> Dữ liệu CCCD được mã hóa AES-256 theo tiêu chuẩn bảo mật thông tin cá nhân.
        </div>

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Đang gửi đơn..." : "Nộp đơn đăng ký thuê phòng"}
        </button>
      </form>
    </div>
  );
}
