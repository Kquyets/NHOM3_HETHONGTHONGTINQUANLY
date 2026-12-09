"use client";

import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Check,
  CheckCircle,
  DeviceMobile,
  Eye,
  EyeSlash,
  LockSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";

export function ProfilePasswordTab() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const hasMinLength = newPassword.length >= 8;
  const hasLetterAndNumber = /[a-zA-Z]/.test(newPassword) && /[0-9]/.test(newPassword);
  const isMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const pwStrength = useMemo(() => {
    if (!newPassword) return 0;
    let score = 0;
    if (newPassword.length >= 6) score += 1;
    if (hasMinLength) score += 1;
    if (hasLetterAndNumber) score += 1;
    if (newPassword.length >= 12 || /[^a-zA-Z0-9]/.test(newPassword)) score += 1;
    return score;
  }, [newPassword, hasMinLength, hasLetterAndNumber]);

  const pwStrengthLabel = ["", "Yếu", "Trung bình", "Khá", "Mạnh"][pwStrength];
  const pwStrengthColor = [
    "",
    "var(--color-danger, #ef4444)",
    "var(--color-warning, #f59e0b)",
    "var(--color-primary, #D2C3F6)",
    "var(--color-success, #10b981)",
  ][pwStrength];

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError("Mật khẩu mới phải có tối thiểu 8 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Mật khẩu xác nhận không khớp.");
      return;
    }

    try {
      setSavingPassword(true);
      await apiClient("/api/profile/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(false), 4000);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Đổi mật khẩu thất bại.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: "var(--space-3)" }}>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Đổi mật khẩu tài khoản</div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
              Mật khẩu phải có độ dài tối thiểu 8 ký tự, bao gồm cả chữ cái và chữ số.
            </div>
          </div>
        </div>

        <div className="card-body">
          <AnimatePresence>
            {passwordSuccess && (
              <motion.div
                className="alert-success"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}
              >
                <CheckCircle size={16} weight="fill" />
                <span>Mật khẩu đã được thay đổi thành công!</span>
              </motion.div>
            )}
            {passwordError && (
              <motion.div
                className="alert-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}
              >
                <WarningCircle size={16} weight="fill" />
                <span>{passwordError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleChangePassword} style={{ display: "grid", gap: 18, maxWidth: 520 }}>
            <div>
              <label htmlFor="currPw" style={{ display: "block", fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", marginBottom: 6 }}>
                Mật khẩu hiện tại
              </label>
              <div className="input-wrapper">
                <input
                  id="currPw"
                  type={showCurrent ? "text" : "password"}
                  required
                  className="form-control"
                  placeholder="Nhập mật khẩu đang sử dụng..."
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowCurrent((p) => !p)}
                  aria-label={showCurrent ? "Ẩn" : "Hiện"}
                >
                  {showCurrent ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="newPw" style={{ display: "block", fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", marginBottom: 6 }}>
                Mật khẩu mới
              </label>
              <div className="input-wrapper">
                <input
                  id="newPw"
                  type={showNew ? "text" : "password"}
                  required
                  className="form-control"
                  placeholder="Tối thiểu 8 ký tự..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowNew((p) => !p)}
                  aria-label={showNew ? "Ẩn" : "Hiện"}
                >
                  {showNew ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {newPassword.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
                    <span className="text-muted">Độ mạnh:</span>
                    <strong style={{ color: pwStrengthColor }}>{pwStrengthLabel}</strong>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: "var(--color-surface-3)", overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${(pwStrength / 4) * 100}%`,
                        background: pwStrengthColor,
                        transition: "all 0.25s ease",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="confPw" style={{ display: "block", fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", marginBottom: 6 }}>
                Xác nhận mật khẩu mới
              </label>
              <div className="input-wrapper">
                <input
                  id="confPw"
                  type={showConfirm ? "text" : "password"}
                  required
                  className="form-control"
                  placeholder="Nhập lại mật khẩu mới..."
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowConfirm((p) => !p)}
                  aria-label={showConfirm ? "Ẩn" : "Hiện"}
                >
                  {showConfirm ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ fontSize: 12, color: "var(--color-fg-3)", display: "grid", gap: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: hasMinLength ? "var(--color-success)" : "inherit" }}>
                <Check size={13} weight={hasMinLength ? "bold" : "regular"} /> Tối thiểu 8 ký tự
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: hasLetterAndNumber ? "var(--color-success)" : "inherit" }}>
                <Check size={13} weight={hasLetterAndNumber ? "bold" : "regular"} /> Chứa cả chữ cái và chữ số
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: isMatch ? "var(--color-success)" : "inherit" }}>
                <Check size={13} weight={isMatch ? "bold" : "regular"} /> Mật khẩu xác nhận trùng khớp
              </div>
            </div>

            <div style={{ paddingTop: 4 }}>
              <button
                type="submit"
                className="btn-primary"
                disabled={savingPassword || !currentPassword || !hasMinLength || !isMatch}
                style={{ minWidth: 150 }}
              >
                <LockSimple size={16} />
                <span>{savingPassword ? "Đang xử lý..." : "Cập nhật mật khẩu"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Phiên đăng nhập &amp; Thiết bị</div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
              Danh sách phiên hoạt động gần đây của tài khoản này.
            </div>
          </div>
        </div>

        <div className="card-body">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <DeviceMobile size={22} style={{ color: "var(--color-fg-2)" }} />
              <div>
                <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-fg)" }}>
                  Trình duyệt Web hiện tại
                </div>
                <div style={{ fontSize: 11.5, color: "var(--color-fg-3)" }}>
                  Mã hóa chuẩn bcrypt • Phiên hợp lệ
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--color-success)" }}>
              <span className="pulse-indicator" style={{ width: 6, height: 6 }} />
              <span>Đang hoạt động</span>
            </div>
          </div>

          <div style={{ fontSize: 12, color: "var(--color-fg-3)", marginTop: 12, lineHeight: 1.5 }}>
            Lưu ý: Khi bạn hoàn tất đổi mật khẩu, toàn bộ các phiên đăng nhập trên các thiết bị khác sẽ được tự động thu hồi (revoke) để đảm bảo an toàn tuyệt đối.
          </div>
        </div>
      </div>
    </div>
  );
}
