"use client";

import { useState, type ChangeEvent } from "react";
import jsQR from "jsqr";
import { Camera, CheckCircle, QrCode } from "@phosphor-icons/react";
import { parseCccdQrPayload, type ParsedCccdQrData } from "../../utils/cccd-qr";

interface CccdQrScannerProps {
  onScanned: (data: ParsedCccdQrData) => void;
}

export function CccdQrScanner({ onScanned }: CccdQrScannerProps) {
  const [rawQrInput, setRawQrInput] = useState("");
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);

  const handleDecodedString = (rawText: string) => {
    const parsed = parseCccdQrPayload(rawText);
    if (!parsed) {
      setScanError(
        "Chuỗi QR không đúng định dạng CCCD gắn chip (VD: 001200012345|012345678|NGUYEN VAN A|15081998|Nam|Cau Giay, Ha Noi|10052021).",
      );
      setScanSuccess(null);
      return;
    }
    setScanError(null);
    setScanSuccess(`Đã quét CCCD thành công: ${parsed.fullName} (CCCD cuối ${parsed.nationalId.slice(-4)})`);
    onScanned(parsed);
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);
    setScanSuccess(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (!decoded?.data) {
          setScanError("Không đọc được mã QR từ ảnh. Vui lòng chụp cận cảnh mã QR góc trên bên phải CCCD.");
          return;
        }
        handleDecodedString(decoded.data);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ padding: 12, borderRadius: 10, border: "1px dashed rgba(37,99,235,0.4)", background: "rgba(37,99,235,0.04)", display: "grid", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontSize: "var(--text-xs)", fontWeight: 700, display: "flex", alignItems: "center", gap: 6, color: "var(--color-primary)" }}>
          <QrCode size={16} weight="fill" /> Điền nhanh từ mã QR CCCD gắn chip
        </div>
        <label className="btn-secondary" style={{ fontSize: 11, padding: "4px 10px", cursor: "pointer" }}>
          <Camera size={13} /> Chụp / Tải ảnh QR CCCD
          <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={handleImageUpload} />
        </label>
      </div>

      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <input
          type="text"
          className="input-field"
          style={{ fontSize: 11, height: 32, flex: 1 }}
          placeholder="Hoặc dán chuỗi QR CCCD..."
          value={rawQrInput}
          onChange={(e) => setRawQrInput(e.target.value)}
        />
        <button
          type="button"
          className="btn-ghost"
          style={{ fontSize: 11, padding: "4px 8px", whiteSpace: "nowrap" }}
          onClick={() => handleDecodedString(rawQrInput)}
        >
          Điền tự động
        </button>
      </div>

      {scanError && <div style={{ fontSize: 11, color: "#dc2626" }}>{scanError}</div>}
      {scanSuccess && (
        <div style={{ fontSize: 11, color: "#059669", display: "flex", alignItems: "center", gap: 4 }}>
          <CheckCircle size={13} weight="fill" /> {scanSuccess}
        </div>
      )}
    </div>
  );
}
