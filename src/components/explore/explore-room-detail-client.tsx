"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck,
  ChatCircleDots,
  CheckCircle,
  Copy,
  Drop,
  Lightning,
  MapPin,
  Phone,
  ShareNetwork,
} from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import { POPULAR_AMENITIES, type ExploreListingItem } from "../../modules/explore/explore.types";
import { formatPhoneNumber, money } from "../../utils/format";
import { RentalApplicationForm } from "../applications/rental-application-form";

export function ExploreRoomDetailClient({ listing }: { listing: ExploreListingItem }) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  // Viewing appointment form
  const [applicantName, setApplicantName] = useState("");
  const [applicantPhone, setApplicantPhone] = useState("");
  const [applicantEmail, setApplicantEmail] = useState("");
  const [preferredDate, setPreferredDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setMinutes(0, 0, 0);
    return tomorrow.toISOString().slice(0, 16);
  });
  const [notes, setNotes] = useState("");
  const [submittingAppt, setSubmittingAppt] = useState(false);
  const [apptSuccess, setApptSuccess] = useState<string | null>(null);
  const [apptError, setApptError] = useState<string | null>(null);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/explore/${listing.id}`
      : `/explore/${listing.id}`;

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleFacebookShare = () => {
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    window.open(fbUrl, "_blank", "noopener,noreferrer");
  };

  const handleZaloShare = () => {
    const zaloUrl = `https://zalo.me/${listing.contactZalo.replace(/[^0-9]/g, "")}`;
    window.open(zaloUrl, "_blank", "noopener,noreferrer");
  };

  const handleBookAppointment = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingAppt(true);
      setApptError(null);
      setApptSuccess(null);
      await apiClient(`/api/explore/${listing.id}/appointments`, {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({
          applicantName,
          applicantPhone,
          applicantEmail: applicantEmail || null,
          preferredDate,
          notes: notes || null,
        }),
      });
      setApptSuccess(
        "Đã gửi lịch hẹn xem phòng trực tiếp đến chủ nhà! Chủ nhà sẽ liên hệ xác nhận sớm nhất.",
      );
      setApplicantName("");
      setApplicantPhone("");
      setApplicantEmail("");
      setNotes("");
    } catch (err) {
      setApptError(err instanceof Error ? err.message : "Đặt lịch thất bại.");
    } finally {
      setSubmittingAppt(false);
    }
  };

  const images =
    listing.imageUrls?.length > 0
      ? listing.imageUrls
      : [
          "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
        ];

  return (
    <main className="main-container" style={{ maxWidth: 1060, paddingBottom: 48 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <Link href="/explore" className="btn-ghost" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-sm)" }}>
          <ArrowLeft size={16} /> Quay lại danh sách phòng
        </Link>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button type="button" className="btn-secondary" style={{ fontSize: "var(--text-xs)" }} onClick={handleZaloShare}>
            <ChatCircleDots size={15} weight="fill" style={{ color: "#0284c7" }} /> Chia sẻ / Nhắn Zalo
          </button>
          <button type="button" className="btn-secondary" style={{ fontSize: "var(--text-xs)" }} onClick={handleFacebookShare}>
            <ShareNetwork size={15} weight="fill" style={{ color: "#1d4ed8" }} /> Chia sẻ Facebook
          </button>
          <button type="button" className="btn-ghost" style={{ fontSize: "var(--text-xs)" }} onClick={() => void handleCopyShareUrl()}>
            <Copy size={14} /> {copied ? "Đã chép link!" : "Sao chép link"}
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20, alignItems: "start" }}>
        {/* Left: Photos + Info */}
        <div style={{ display: "grid", gap: 16 }}>
          <div className="card" style={{ padding: 14 }}>
            <div style={{ borderRadius: 12, overflow: "hidden", background: "#0f172a", height: 320 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[activeImageIndex] || images[0]}
                alt={listing.listingTitle}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </div>
            {images.length > 1 && (
              <div style={{ display: "flex", gap: 8, marginTop: 10, overflowX: "auto" }}>
                {images.map((url, idx) => (
                  <button
                    key={url + idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    style={{
                      width: 64,
                      height: 48,
                      padding: 0,
                      borderRadius: 8,
                      overflow: "hidden",
                      border: idx === activeImageIndex ? "2px solid var(--color-primary)" : "1px solid var(--color-border)",
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card" style={{ padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
              <div>
                <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 700, margin: "0 0 6px" }}>{listing.listingTitle}</h1>
                <div className="text-muted" style={{ fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 5 }}>
                  <MapPin size={14} style={{ color: "var(--color-primary)" }} />
                  {listing.address} ({listing.district}, {listing.city})
                </div>
              </div>
              <div style={{ fontSize: "var(--text-xl)", fontWeight: 800, color: "#dc2626", fontFamily: "var(--font-mono)" }}>
                {money.format(listing.monthlyRent)}<span style={{ fontSize: 12, fontWeight: 500 }}>/tháng</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: "var(--text-xs)", marginBottom: 14 }}>
              <span className="badge ready">Phòng {listing.roomNumber}</span>
              {listing.areaM2 && <span className="badge">{listing.areaM2} m²</span>}
              {listing.floor && <span className="badge">Tầng {listing.floor}</span>}
              <span className="badge">
                <Lightning size={12} style={{ color: "#eab308" }} /> Điện: {listing.electricityRate ? `${money.format(listing.electricityRate)}/kWh` : "Theo biểu giá nhà trọ"}
              </span>
              <span className="badge">
                <Drop size={12} style={{ color: "#06b6d4" }} /> Nước: {listing.waterRate ? `${money.format(listing.waterRate)}/m³` : "Theo biểu giá nhà trọ"}
              </span>
            </div>

            <p style={{ fontSize: "var(--text-sm)", lineHeight: 1.65, color: "var(--color-fg-2)", marginBottom: 14 }}>
              {listing.listingDescription}
            </p>

            <h2 style={{ fontSize: "var(--text-sm)", fontWeight: 700, marginBottom: 8 }}>Tiện ích phòng</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 8 }}>
              {POPULAR_AMENITIES.map((a) => {
                const active = listing.amenities?.includes(a.id);
                return (
                  <div
                    key={a.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 10px",
                      borderRadius: 8,
                      fontSize: 12,
                      opacity: active ? 1 : 0.45,
                      border: "1px solid var(--color-border)",
                      background: active ? "rgba(16,185,129,0.08)" : "transparent",
                    }}
                  >
                    <CheckCircle size={14} weight={active ? "fill" : "regular"} style={{ color: active ? "#10b981" : "var(--color-fg-3)" }} />
                    <span>{a.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Viewing Appointment + Direct Contact */}
        <div style={{ display: "grid", gap: 16 }}>
          <div className="card" style={{ padding: 18 }}>
            <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: "0 0 6px", display: "flex", alignItems: "center", gap: 8 }}>
              <CalendarCheck size={20} style={{ color: "var(--color-primary)" }} />
              Đặt lịch hẹn xem phòng
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "0 0 12px" }}>
              Thông tin sẽ gửi trực tiếp đến chủ nhà/quản lý {listing.propertyName}.
            </p>

            {apptSuccess && (
              <div style={{ padding: "10px 12px", borderRadius: 8, background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)", color: "#047857", fontSize: "var(--text-xs)", marginBottom: 10 }}>
                {apptSuccess}
              </div>
            )}
            {apptError && <div className="alert-error" role="alert" style={{ marginBottom: 10, fontSize: "var(--text-xs)" }}>{apptError}</div>}

            <form onSubmit={handleBookAppointment} style={{ display: "grid", gap: 10 }}>
              <div>
                <label className="field-label" htmlFor="appt-name">Họ và tên *</label>
                <input id="appt-name" type="text" required className="input-field" placeholder="Nguyễn Văn A" value={applicantName} onChange={(e) => setApplicantName(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="appt-phone">Số điện thoại *</label>
                <input id="appt-phone" type="tel" required className="input-field" placeholder="0912 345 678" value={applicantPhone} onChange={(e) => setApplicantPhone(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="appt-email">Email (nếu có)</label>
                <input id="appt-email" type="email" className="input-field" placeholder="email@example.com" value={applicantEmail} onChange={(e) => setApplicantEmail(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="appt-date">Ngày giờ dự kiến xem phòng *</label>
                <input id="appt-date" type="datetime-local" required className="input-field" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="appt-notes">Ghi chú thêm</label>
                <textarea id="appt-notes" rows={2} className="input-field" placeholder="VD: Xem buổi chiều sau 17h..." value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <button type="submit" className="btn-primary" disabled={submittingAppt}>
                {submittingAppt ? "Đang gửi lịch hẹn..." : "Gửi lịch hẹn cho chủ nhà"}
              </button>
            </form>

            <div style={{ borderTop: "1px solid var(--color-border)", marginTop: 14, paddingTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <a href={`tel:${listing.contactPhone}`} className="btn-secondary" style={{ flex: 1, justifyContent: "center", textDecoration: "none", fontSize: "var(--text-xs)" }}>
                <Phone size={15} weight="fill" /> {formatPhoneNumber(listing.contactPhone)}
              </a>
              <a href={`https://zalo.me/${listing.contactZalo.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className="btn-secondary" style={{ flex: 1, justifyContent: "center", textDecoration: "none", fontSize: "var(--text-xs)" }}>
                <ChatCircleDots size={15} weight="fill" /> Chat Zalo
              </a>
            </div>
          </div>

          <RentalApplicationForm
            roomId={listing.id}
            propertyName={listing.propertyName}
            roomNumber={listing.roomNumber}
          />
        </div>
      </div>
    </main>
  );
}
