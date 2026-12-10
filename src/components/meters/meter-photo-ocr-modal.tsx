"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { motion } from "motion/react";
import {
  Camera,
  CheckCircle,
  Sparkle,
  Warning,
  X,
} from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { MeterOcrResult } from "../../modules/meters/meter-ocr.service";
import type { UtilityType } from "../../modules/meters/meter.service";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";

interface MeterPhotoOcrModalProps {
  mode: "staff" | "tenant";
  properties?: PropertyRow[];
  defaultPropertyId?: string;
  defaultRoomId?: string;
  defaultRoomNumber?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function MeterPhotoOcrModal({
  mode,
  properties = [],
  defaultPropertyId = "",
  defaultRoomId = "",
  defaultRoomNumber = "",
  onClose,
  onSaved,
}: MeterPhotoOcrModalProps) {
  const [propertyId, setPropertyId] = useState(defaultPropertyId);
  const [roomsList, setRoomsList] = useState<RoomRow[]>([]);
  const [roomId, setRoomId] = useState(defaultRoomId);
  const [utilityType, setUtilityType] = useState<UtilityType>("electricity");
  const [billingPeriod, setBillingPeriod] = useState(
    `${new Date().toISOString().slice(0, 7)}-01`,
  );

  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [filename, setFilename] = useState<string>("");
  const [analyzing, setAnalyzing] = useState(false);
  const [ocrResult, setOcrResult] = useState<MeterOcrResult | null>(null);
  const [confirmedValue, setConfirmedValue] = useState<string>("");
  const [previousOverride, setPreviousOverride] = useState<string>("");
  const [unitPrice, setUnitPrice] = useState<string>("3800");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "staff" || !propertyId) return;
    let cancelled = false;
    async function loadRooms() {
      try {
        const res = await apiClient<{ rooms: RoomRow[] }>(`/api/properties/${propertyId}/rooms`);
        if (!cancelled) {
          setRoomsList(res.rooms || []);
          if (!defaultRoomId && res.rooms?.length) {
            setRoomId(res.rooms[0].id);
          }
        }
      } catch {
        if (!cancelled) setRoomsList([]);
      }
    }
    void loadRooms();
    return () => {
      cancelled = true;
    };
  }, [mode, propertyId, defaultRoomId]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError("Kích thước ảnh tối đa là 6MB.");
      return;
    }
    setFilename(file.name);
    setOcrResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!imageDataUrl) {
      setError("Vui lòng chọn hoặc chụp ảnh công tơ trước.");
      return;
    }
    try {
      setAnalyzing(true);
      setError(null);
      const res = await apiClient<MeterOcrResult>("/api/meters/ocr", {
        method: "POST",
        body: JSON.stringify({
          imageDataUrl,
          filename,
          utilityType,
          roomId: roomId || undefined,
          previousValue: previousOverride ? Number(previousOverride) : undefined,
        }),
      });
      setOcrResult(res);
      setConfirmedValue(String(res.detectedReading));
      if (res.previousValue !== null && !previousOverride) {
        setPreviousOverride(String(res.previousValue));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể nhận diện chỉ số từ ảnh.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmSave = async () => {
    const currentNum = Number(confirmedValue);
    if (!Number.isFinite(currentNum) || currentNum < 0) {
      setError("Chỉ số xác nhận không hợp lệ.");
      return;
    }
    try {
      setSaving(true);
      setError(null);

      if (mode === "tenant") {
        await apiClient("/api/meters/ocr", {
          method: "POST",
          body: JSON.stringify({
            action: "tenant-submit",
            roomId,
            utilityType,
            confirmedReading: currentNum,
            previousValue: previousOverride ? Number(previousOverride) : null,
          }),
        });
        onSaved(`Đã gửi ảnh & xác nhận chỉ số ${utilityType === "electricity" ? "điện" : "nước"} (${currentNum}) cho chủ nhà!`);
        return;
      }

      const prevNum = previousOverride ? Number(previousOverride) : 0;
      await apiClient("/api/meters", {
        method: "POST",
        body: JSON.stringify({
          roomId,
          propertyId,
          utilityType,
          billingPeriod,
          previousValue: prevNum,
          currentValue: currentNum,
          unitPriceSnapshot: Number(unitPrice || (utilityType === "electricity" ? 3800 : 120000)),
        }),
      });
      onSaved(`Đã xác nhận và lưu chỉ số ${utilityType === "electricity" ? "điện" : "nước"} (${currentNum}) thành công!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lưu chỉ số thất bại.");
    } finally {
      setSaving(false);
    }
  };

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
        zIndex: 120,
        padding: 12,
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        className="card"
        style={{ maxWidth: 560, width: "100%", maxHeight: "92vh", overflowY: "auto", padding: "20px 22px" }}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <Camera size={20} style={{ color: "var(--color-primary)" }} />
              Đọc chỉ số công tơ từ ảnh (AI)
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "4px 0 0" }}>
              {mode === "tenant"
                ? `Phòng ${defaultRoomNumber} • Chụp mặt đồng hồ để AI đọc số & gửi chủ nhà đối chiếu.`
                : "Chụp ảnh công tơ, hệ thống AI tự động đọc số, cảnh báo bất thường trước khi bạn xác nhận lưu."}
            </p>
          </div>
          <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
            <X size={15} />
          </button>
        </div>

        {error && <div className="alert-error" role="alert" style={{ marginBottom: 10, fontSize: "var(--text-xs)" }}>{error}</div>}

        <div style={{ display: "grid", gap: 10 }}>
          {mode === "staff" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
              <div>
                <label className="field-label" htmlFor="ocr-prop">Nhà trọ</label>
                <select id="ocr-prop" className="form-control" value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="ocr-room">Phòng</label>
                <select id="ocr-room" className="form-control" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                  {roomsList.map((r) => (
                    <option key={r.id} value={r.id}>Phòng {r.roomNumber}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="ocr-period">Kỳ chốt (Ngày 01)</label>
                <input id="ocr-period" type="date" className="form-control" value={billingPeriod} onChange={(e) => setBillingPeriod(e.target.value)} />
              </div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div>
              <label className="field-label" htmlFor="ocr-type">Loại công tơ</label>
              <select
                id="ocr-type"
                className="form-control"
                value={utilityType}
                onChange={(e) => {
                  const next = e.target.value as UtilityType;
                  setUtilityType(next);
                  setUnitPrice(next === "electricity" ? "3800" : "120000");
                }}
              >
                <option value="electricity">Công tơ Điện (kWh)</option>
                <option value="water">Đồng hồ Nước (m³)</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="ocr-prev">Chỉ số kỳ trước (tự lấy nếu có)</label>
              <input id="ocr-prev" type="number" step="0.1" min="0" className="form-control" placeholder="VD: 1240" value={previousOverride} onChange={(e) => setPreviousOverride(e.target.value)} />
            </div>
          </div>

          <label style={{ border: "1.5px dashed var(--color-border)", borderRadius: 10, padding: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, cursor: "pointer", background: "var(--color-surface)" }}>
            <Camera size={24} style={{ color: "var(--color-primary)" }} />
            <span style={{ fontSize: "var(--text-xs)", fontWeight: 600 }}>
              {filename ? `Đã chọn: ${filename}` : "Chụp ảnh hoặc tải ảnh mặt đồng hồ công tơ"}
            </span>
            <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={handleFileChange} />
          </label>

          {imageDataUrl && (
            <div style={{ textAlign: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageDataUrl} alt="Ảnh công tơ" style={{ maxHeight: 160, maxWidth: "100%", borderRadius: 8, border: "1px solid var(--color-border)", objectFit: "contain" }} />
            </div>
          )}

          <button type="button" className="btn-primary" disabled={!imageDataUrl || analyzing} onClick={() => void handleAnalyze()}>
            <Sparkle size={15} weight="fill" /> {analyzing ? "Đang phân tích ảnh công tơ..." : "Đọc chỉ số từ ảnh"}
          </button>

          {ocrResult && (
            <div style={{ border: "1px solid var(--color-border)", borderRadius: 10, padding: 14, background: "var(--color-surface)", display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                <span style={{ fontSize: "var(--text-xs)", fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
                  <CheckCircle size={15} style={{ color: "#10b981" }} weight="fill" />
                  AI đề xuất: <code style={{ fontSize: 15, color: "var(--color-primary)" }}>{ocrResult.detectedReading}</code>
                </span>
                <span className="badge" style={{ fontSize: 10 }}>
                  Độ tin cậy: {Math.round(ocrResult.confidence * 100)}% ({ocrResult.provider})
                </span>
              </div>

              {ocrResult.anomaly.flagged && (
                <div style={{
                  padding: "8px 10px",
                  borderRadius: 8,
                  background: ocrResult.anomaly.severity === "critical" ? "rgba(239,68,68,0.12)" : "rgba(245,158,11,0.12)",
                  border: `1px solid ${ocrResult.anomaly.severity === "critical" ? "#ef4444" : "#f59e0b"}`,
                  color: ocrResult.anomaly.severity === "critical" ? "#dc2626" : "#b45309",
                  fontSize: "var(--text-xs)",
                  display: "flex",
                  gap: 6,
                  alignItems: "flex-start",
                }}>
                  <Warning size={16} weight="fill" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{ocrResult.anomaly.message}</span>
                </div>
              )}

              {!ocrResult.anomaly.flagged && (
                <div style={{ fontSize: "var(--text-xs)", color: "#059669" }}>
                  {ocrResult.anomaly.message}
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: mode === "staff" ? "1fr 1fr" : "1fr", gap: 8 }}>
                <div>
                  <label className="field-label" htmlFor="ocr-confirm">Xác nhận / Chỉnh sửa chỉ số *</label>
                  <input id="ocr-confirm" type="number" step="0.1" min="0" className="form-control" value={confirmedValue} onChange={(e) => setConfirmedValue(e.target.value)} />
                </div>
                {mode === "staff" && (
                  <div>
                    <label className="field-label" htmlFor="ocr-price">Đơn giá áp dụng (VND)</label>
                    <input id="ocr-price" type="number" min="0" className="form-control" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
                  </div>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="btn-ghost" onClick={onClose}>Hủy</button>
                <button type="button" className="btn-primary" disabled={saving} onClick={() => void handleConfirmSave()}>
                  {saving ? "Đang lưu..." : mode === "tenant" ? "Xác nhận gửi chủ nhà" : "Xác nhận & Lưu chỉ số"}
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
