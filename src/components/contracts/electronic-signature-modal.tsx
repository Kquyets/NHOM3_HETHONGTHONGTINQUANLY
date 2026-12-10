"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  CheckCircle,
  DownloadSimple,
  Eraser,
  Fingerprint,
  LockKey,
  PenNib,
  ShieldCheck,
  Warning,
  X,
} from "@phosphor-icons/react";
import { apiClient, getStoredToken } from "../../lib/api-client";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type {
  ContractSigningSummary,
  OtpChannel,
} from "../../modules/contracts/contract-signing.service";

interface ElectronicSignatureModalProps {
  contract: ContractRow;
  userRole?: string;
  onClose: () => void;
  onSigned?: () => void;
}

export function ElectronicSignatureModal({
  contract,
  userRole,
  onClose,
  onSigned,
}: ElectronicSignatureModalProps) {
  const [summary, setSummary] = useState<ContractSigningSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [otpChannel, setOtpChannel] = useState<OtpChannel>("email");
  const [otpDestination, setOtpDestination] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [submittingSign, setSubmittingSign] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [bumpingVersion, setBumpingVersion] = useState(false);

  // Mobile-friendly HTML5 Pointer Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient<ContractSigningSummary>(`/api/contracts/${contract.id}/sign`);
      setSummary(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải trạng thái chữ ký điện tử.");
    } finally {
      setLoading(false);
    }
  }, [contract.id]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / Math.max(1, rect.width),
      y: ((e.clientY - rect.top) * canvas.height) / Math.max(1, rect.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPointerPos(e);
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawingRef.current = true;
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    drawingRef.current = false;
    try {
      canvasRef.current.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
  };

  const handleRequestOtp = async () => {
    try {
      setSendingOtp(true);
      setError(null);
      const res = await apiClient<{
        channel: OtpChannel;
        maskedDestination: string;
        devOtpPreview?: string;
      }>(`/api/contracts/${contract.id}/sign/otp`, {
        method: "POST",
        body: JSON.stringify({ channel: otpChannel }),
      });
      setOtpDestination(res.maskedDestination);
      setDevOtpHint(res.devOtpPreview ?? null);
      setSuccessMsg(`Đã gửi mã OTP qua ${res.channel.toUpperCase()} tới ${res.maskedDestination}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gửi OTP thất bại.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmitSignature = async () => {
    if (!canvasRef.current || !hasStroke) {
      setError("Vui lòng ký trực tiếp lên khung chữ ký trước khi xác nhận.");
      return;
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError("Vui lòng nhập đủ 6 chữ số mã OTP xác thực.");
      return;
    }
    try {
      setSubmittingSign(true);
      setError(null);
      const signatureDataUrl = canvasRef.current.toDataURL("image/png");
      const res = await apiClient<ContractSigningSummary>(`/api/contracts/${contract.id}/sign`, {
        method: "POST",
        body: JSON.stringify({ otpCode: otpCode.trim(), signatureDataUrl }),
      });
      setSummary(res);
      setOtpCode("");
      setDevOtpHint(null);
      setSuccessMsg("Đã ký điện tử & lưu dấu vết SHA-256 thành công!");
      onSigned?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ký hợp đồng thất bại.");
    } finally {
      setSubmittingSign(false);
    }
  };

  const handleBumpVersion = async () => {
    try {
      setBumpingVersion(true);
      setError(null);
      const res = await apiClient<ContractSigningSummary>(`/api/contracts/${contract.id}/sign`, {
        method: "POST",
        body: JSON.stringify({ action: "bump-version" }),
      });
      setSummary(res);
      setSuccessMsg(`Đã phát hành phiên bản hợp đồng v${res.contractVersion} để hai bên ký lại.`);
      onSigned?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể nâng phiên bản hợp đồng.");
    } finally {
      setBumpingVersion(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      setError(null);
      const token = getStoredToken();
      const response = await fetch(`/api/contracts/${contract.id}/pdf`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        throw new Error("Không thể tạo file PDF hợp đồng.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Hop_dong_Phong_${contract.roomNumber}_v${summary?.contractVersion ?? 1}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tải PDF thất bại.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const currentVersionSigs =
    summary?.signatures.filter((s) => s.contractVersion === summary.contractVersion) ?? [];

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
        style={{ maxWidth: 680, width: "100%", maxHeight: "92vh", overflowY: "auto", padding: "20px 22px" }}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <PenNib size={20} style={{ color: "var(--color-primary)" }} />
              Ký hợp đồng điện tử — Phòng {contract.roomNumber}
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "4px 0 0" }}>
              {contract.propertyName} • Phiên bản v{summary?.contractVersion ?? contract.version ?? 1} • Hỗ trợ ký tay trên điện thoại
            </p>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button type="button" className="btn-secondary" style={{ fontSize: "var(--text-xs)", padding: "5px 10px" }} disabled={downloadingPdf} onClick={() => void handleDownloadPdf()}>
              <DownloadSimple size={14} /> {downloadingPdf ? "Đang xuất..." : "Tải PDF xác thực"}
            </button>
            <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
              <X size={15} />
            </button>
          </div>
        </div>

        {error && (
          <div className="alert-error" role="alert" style={{ marginBottom: 10, fontSize: "var(--text-xs)" }}>
            {error}
          </div>
        )}
        {successMsg && (
          <div style={{ padding: "8px 12px", borderRadius: 8, background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)", color: "#047857", fontSize: "var(--text-xs)", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
            <CheckCircle size={15} weight="fill" /> <span>{successMsg}</span>
          </div>
        )}

        {loading || !summary ? (
          <div className="skeleton" style={{ height: 180 }} />
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {/* SHA-256 Integrity Status Box */}
            <div style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: `1px solid ${summary.integrity.hashMismatch ? "#ef4444" : summary.integrity.status === "verified" ? "#10b981" : "var(--color-border)"}`,
              background: summary.integrity.hashMismatch ? "rgba(239,68,68,0.1)" : summary.integrity.status === "verified" ? "rgba(16,185,129,0.08)" : "var(--color-surface)",
              fontSize: "var(--text-xs)",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, color: summary.integrity.hashMismatch ? "#dc2626" : summary.integrity.status === "verified" ? "#059669" : "var(--color-fg)" }}>
                  {summary.integrity.hashMismatch ? <Warning size={16} weight="fill" /> : <ShieldCheck size={16} weight="fill" />}
                  <span>{summary.integrity.message}</span>
                </div>
                {summary.integrity.hashMismatch && (userRole === "owner" || userRole === "manager") && (
                  <button type="button" className="btn-primary" style={{ padding: "4px 10px", fontSize: 11 }} disabled={bumpingVersion} onClick={() => void handleBumpVersion()}>
                    {bumpingVersion ? "Đang tạo..." : `Tạo bản v${summary.contractVersion + 1} để ký lại`}
                  </button>
                )}
              </div>
              <div style={{ marginTop: 6, fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--color-fg-3)", wordBreak: "break-all" }}>
                <div><LockKey size={11} style={{ verticalAlign: "middle" }} /> SHA-256 hiện tại: {summary.integrity.currentHash}</div>
                {summary.integrity.sealedHash && summary.integrity.sealedHash !== summary.integrity.currentHash && (
                  <div style={{ color: "#dc2626" }}>SHA-256 niêm phong lúc ký: {summary.integrity.sealedHash}</div>
                )}
              </div>
            </div>

            {/* Dual-party signature records */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 10 }}>
              {(["landlord", "tenant"] as const).map((party) => {
                const sig = currentVersionSigs.find((s) => s.signerRole === party);
                const label = party === "landlord" ? "Bên A (Chủ nhà / Quản lý)" : "Bên B (Khách thuê)";
                return (
                  <div key={party} style={{ border: "1px solid var(--color-border)", borderRadius: 10, padding: 12, background: "var(--color-surface)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <strong style={{ fontSize: "var(--text-xs)" }}>{label}</strong>
                      <span className={sig ? "badge ready" : "badge"} style={{ fontSize: 10 }}>
                        {sig ? "Đã ký OTP" : "Chưa ký"}
                      </span>
                    </div>
                    {sig ? (
                      <div style={{ fontSize: 11, color: "var(--color-fg-2)", display: "grid", gap: 3 }}>
                        <div>Người ký: <strong>{sig.signerName}</strong></div>
                        <div>OTP {sig.otpChannel.toUpperCase()}: {sig.signerContact}</div>
                        <div>Thời gian: {new Date(sig.signedAt).toLocaleString("vi-VN")}</div>
                        <div>IP: <code>{sig.ipAddress}</code> • v{sig.contractVersion}</div>
                        <div style={{ background: "#fff", borderRadius: 6, border: "1px solid var(--color-border)", padding: 4, marginTop: 4, textAlign: "center" }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={sig.signatureDataUrl} alt={`Chữ ký ${label}`} style={{ maxHeight: 54, maxWidth: "100%", objectFit: "contain" }} />
                        </div>
                      </div>
                    ) : (
                      <p className="text-muted" style={{ fontSize: 11, margin: "6px 0 0" }}>
                        Chờ {party === "landlord" ? "chủ nhà" : "khách thuê"} xác thực OTP và ký xác nhận.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active Signing Pad for current actor */}
            {summary.canSignCurrentRole && (
              <div style={{ border: "1px solid rgba(37,99,235,0.25)", borderRadius: 10, padding: 14, background: "rgba(37,99,235,0.03)" }}>
                <div style={{ fontSize: "var(--text-sm)", fontWeight: 700, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                  <Fingerprint size={17} style={{ color: "var(--color-primary)" }} />
                  Ký xác nhận phía {summary.signerRole === "landlord" ? "Chủ nhà (Bên A)" : "Khách thuê (Bên B)"}
                </div>

                {/* Step 1: OTP Channel & Request */}
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
                  <select className="form-control" style={{ width: "auto", fontSize: "var(--text-xs)" }} value={otpChannel} onChange={(e) => setOtpChannel(e.target.value as OtpChannel)}>
                    <option value="email">Nhận OTP qua Email</option>
                    <option value="sms">Nhận OTP qua SMS (SĐT)</option>
                  </select>
                  <button type="button" className="btn-secondary" style={{ fontSize: "var(--text-xs)" }} disabled={sendingOtp} onClick={() => void handleRequestOtp()}>
                    {sendingOtp ? "Đang gửi..." : otpDestination ? "Gửi lại OTP" : "Gửi mã OTP"}
                  </button>
                  {devOtpHint && (
                    <span className="badge maintenance" style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>
                      Mã OTP thử nghiệm: {devOtpHint}
                    </span>
                  )}
                </div>

                {/* Step 2: Touch/Mouse Signature Pad */}
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, fontSize: 11 }}>
                    <span className="text-muted">Vẽ chữ ký bằng ngón tay hoặc chuột trong khung trắng:</span>
                    <button type="button" className="btn-ghost" style={{ padding: "2px 6px", fontSize: 11 }} onClick={clearCanvas}>
                      <Eraser size={12} /> Xóa ký lại
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={560}
                    height={160}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    style={{
                      width: "100%",
                      height: 150,
                      background: "#ffffff",
                      border: "1.5px dashed #94a3b8",
                      borderRadius: 8,
                      touchAction: "none",
                      cursor: "crosshair",
                      display: "block",
                    }}
                  />
                </div>

                {/* Step 3: OTP Code & Sign CTA */}
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-control"
                    style={{ maxWidth: 160, fontFamily: "var(--font-mono)", letterSpacing: "2px" }}
                    placeholder="Nhập 6 số OTP"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={submittingSign || !hasStroke || otpCode.trim().length !== 6}
                    onClick={() => void handleSubmitSignature()}
                  >
                    {submittingSign ? "Đang niêm phong SHA-256..." : "Xác thực OTP & Ký hợp đồng"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
