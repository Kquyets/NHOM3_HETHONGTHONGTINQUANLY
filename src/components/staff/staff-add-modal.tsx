"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  Check,
  CheckCircle,
  Copy,
  Eye,
  EyeSlash,
  Link,
  ShieldCheck,
  UserCirclePlus,
  X,
} from "@phosphor-icons/react";
import { formatPhoneNumber } from "../../utils/format";
import type { CreatedAccountInfo, PropertyOption } from "./staff-types";

type StaffAddModalProps = {
  properties: PropertyOption[];
  addMode: "create" | "assign";
  staffFullName: string;
  staffPhone: string;
  staffEmail: string;
  staffPassword: string;
  emailOrPhone: string;
  selectedPropertyIds: string[];
  submitting: boolean;
  createdAccountInfo: CreatedAccountInfo | null;
  onModeChange: (mode: "create" | "assign") => void;
  onFullNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onEmailOrPhoneChange: (v: string) => void;
  onSelectedPropertiesChange: (ids: string[]) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
};

export function StaffAddModal({
  properties,
  addMode,
  staffFullName,
  staffPhone,
  staffEmail,
  staffPassword,
  emailOrPhone,
  selectedPropertyIds,
  submitting,
  createdAccountInfo,
  onModeChange,
  onFullNameChange,
  onPhoneChange,
  onEmailChange,
  onPasswordChange,
  onEmailOrPhoneChange,
  onSelectedPropertiesChange,
  onSubmit,
  onClose,
}: StaffAddModalProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedInfo, setCopiedInfo] = useState(false);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.45)",
          backdropFilter: "blur(4px)",
        }}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 520,
          maxHeight: "90vh",
          backgroundColor: "var(--color-bg-panel, #ffffff)",
          borderRadius: 14,
          boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
          border: "1px solid var(--color-border)",
          zIndex: 1,
          overflowY: "auto",
        }}
      >
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--color-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <h3 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={20} color="var(--color-primary)" weight="fill" />
            Thêm nhân viên vào Ban quản lý
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-fg-3)" }}
          >
            <X size={18} />
          </button>
        </div>

        {createdAccountInfo ? (
          <div style={{ padding: "24px 20px" }}>
            <div style={{ textAlign: "center", marginBottom: 18 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  background: "rgba(16, 185, 129, 0.12)",
                  color: "var(--color-success)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 12px",
                }}
              >
                <CheckCircle size={28} weight="fill" />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 6px" }}>
                {createdAccountInfo.isNewUser
                  ? "Tài khoản Quản lý đã sẵn sàng!"
                  : "Đã phân quyền Quản lý thành công!"}
              </h3>
              <p style={{ color: "var(--color-fg-2)", fontSize: 13, margin: 0 }}>
                {createdAccountInfo.isNewUser
                  ? "Bạn có thể sao chép thông tin đăng nhập bên dưới để gửi cho người quản lý."
                  : "Tài khoản đã được gán quyền quản lý các cơ sở được chỉ định."}
              </p>
            </div>

            <div
              style={{
                background: "var(--color-bg-subtle, rgba(0,0,0,0.03))",
                borderRadius: "var(--radius-md)",
                padding: "14px 16px",
                border: "1px solid var(--color-border)",
                marginBottom: 18,
                fontSize: 13.5,
                display: "flex",
                flexDirection: "column",
                gap: 9,
              }}
            >
              <div>
                <span style={{ color: "var(--color-fg-3)" }}>Người quản lý: </span>
                <strong>{createdAccountInfo.fullName}</strong>
              </div>
              <div>
                <span style={{ color: "var(--color-fg-3)" }}>Tài khoản đăng nhập (SĐT): </span>
                <strong style={{ color: "var(--color-primary)" }}>
                  {formatPhoneNumber(createdAccountInfo.phone)}
                </strong>
              </div>
              {createdAccountInfo.password && (
                <div>
                  <span style={{ color: "var(--color-fg-3)" }}>Mật khẩu đăng nhập: </span>
                  <strong style={{ color: "var(--color-primary)", letterSpacing: "0.03em" }}>
                    {createdAccountInfo.password}
                  </strong>
                </div>
              )}
              <div>
                <span style={{ color: "var(--color-fg-3)" }}>Cơ sở quản lý: </span>
                <span>{createdAccountInfo.properties.join(", ")}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              {createdAccountInfo.password && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                  onClick={() => {
                    const textToCopy = `HManagers - Thông tin tài khoản Quản lý nhà trọ:\n- Người quản lý: ${createdAccountInfo.fullName}\n- Tài khoản đăng nhập (SĐT): ${formatPhoneNumber(createdAccountInfo.phone)}\n- Mật khẩu: ${createdAccountInfo.password}\n- Cơ sở: ${createdAccountInfo.properties.join(", ")}\nĐăng nhập tại trang web HManagers: ${window.location.origin}/login`;
                    navigator.clipboard.writeText(textToCopy);
                    setCopiedInfo(true);
                    setTimeout(() => setCopiedInfo(false), 2500);
                  }}
                >
                  {copiedInfo ? <Check size={16} color="var(--color-success)" /> : <Copy size={16} />}
                  {copiedInfo ? "Đã sao chép!" : "Sao chép gửi Zalo"}
                </button>
              )}
              <button type="button" className="btn-primary" onClick={onClose}>
                Hoàn tất
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", borderBottom: "1px solid var(--color-border)", padding: "0 20px" }}>
              <button
                type="button"
                onClick={() => onModeChange("create")}
                style={{
                  padding: "12px 14px",
                  fontSize: 13.5,
                  fontWeight: 600,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: addMode === "create" ? "var(--color-primary)" : "var(--color-fg-3)",
                  borderBottom: addMode === "create" ? "2px solid var(--color-primary)" : "2px solid transparent",
                  marginBottom: -1,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <UserCirclePlus size={15} />
                Tạo tài khoản Quản lý mới
              </button>
              <button
                type="button"
                onClick={() => onModeChange("assign")}
                style={{
                  padding: "12px 14px",
                  fontSize: 13.5,
                  fontWeight: 600,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: addMode === "assign" ? "var(--color-primary)" : "var(--color-fg-3)",
                  borderBottom: addMode === "assign" ? "2px solid var(--color-primary)" : "2px solid transparent",
                  marginBottom: -1,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Link size={15} />
                Phân quyền tài khoản có sẵn
              </button>
            </div>

            <form onSubmit={onSubmit} style={{ padding: "20px" }}>
              {addMode === "create" ? (
                <>
                  <div className="form-grid-2" style={{ gap: 12, marginBottom: 14 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="staffFullName" style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>
                        Họ và tên quản lý *
                      </label>
                      <input
                        id="staffFullName"
                        type="text"
                        className="form-control"
                        placeholder="VD: Nguyễn Văn B"
                        value={staffFullName}
                        onChange={(e) => onFullNameChange(e.target.value)}
                        required
                        autoFocus
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="staffPhone" style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>
                        Số điện thoại đăng nhập *
                      </label>
                      <input
                        id="staffPhone"
                        type="tel"
                        className="form-control"
                        placeholder="VD: 0912.345.678"
                        value={staffPhone}
                        onChange={(e) => onPhoneChange(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-grid-2" style={{ gap: 12, marginBottom: 14 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="staffEmail" style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>
                        Gmail / Email <span style={{ fontWeight: 400, color: "var(--color-fg-3)" }}>(tùy chọn)</span>
                      </label>
                      <input
                        id="staffEmail"
                        type="email"
                        className="form-control"
                        placeholder="quanly@gmail.com"
                        value={staffEmail}
                        onChange={(e) => onEmailChange(e.target.value)}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="staffPassword" style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>
                        Mật khẩu khởi tạo *
                      </label>
                      <div style={{ position: "relative" }}>
                        <input
                          id="staffPassword"
                          type={showPassword ? "text" : "password"}
                          className="form-control"
                          style={{ paddingRight: 40 }}
                          placeholder="Mật khẩu"
                          value={staffPassword}
                          onChange={(e) => onPasswordChange(e.target.value)}
                          required
                          minLength={6}
                        />
                        <button
                          type="button"
                          className="input-icon-btn"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        >
                          {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: "rgba(99, 102, 241, 0.08)",
                      borderRadius: "var(--radius-md)",
                      padding: "8px 12px",
                      fontSize: 12,
                      color: "var(--color-fg-2)",
                      lineHeight: 1.5,
                      marginBottom: 16,
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 6,
                    }}
                  >
                    <ShieldCheck size={14} style={{ marginTop: 1, flexShrink: 0 }} color="var(--color-primary)" />
                    <span>
                      Người quản lý sẽ dùng <strong>Số điện thoại</strong> và <strong>Mật khẩu</strong> trên để đăng nhập trực tiếp tại trang đăng nhập.
                    </span>
                  </div>
                </>
              ) : (
                <div className="form-group" style={{ marginBottom: 16 }}>
                  <label htmlFor="staff-account" style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>
                    Số điện thoại hoặc Gmail tài khoản nhân viên *
                  </label>
                  <input
                    id="staff-account"
                    type="text"
                    className="form-control"
                    placeholder="VD: 0912.345.678 hoặc quanly@gmail.com"
                    value={emailOrPhone}
                    onChange={(e) => onEmailOrPhoneChange(e.target.value)}
                    required
                    autoFocus
                  />
                  <p className="text-muted" style={{ fontSize: 11, marginTop: 4 }}>
                    Lưu ý: Nhân viên cần đã có tài khoản trên hệ thống HManagers.
                  </p>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: 20 }}>
                <label style={{ fontWeight: 600, fontSize: "var(--text-sm)", display: "block", marginBottom: 8 }}>
                  Chọn nhà trọ phân công quản lý *
                </label>
                {properties.length === 0 ? (
                  <p className="text-muted text-sm">Chưa có nhà trọ nào để phân công.</p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      maxHeight: 160,
                      overflowY: "auto",
                      padding: 8,
                      borderRadius: 8,
                      border: "1px solid var(--color-border)",
                      backgroundColor: "var(--color-bg-subtle, rgba(0,0,0,0.02))",
                    }}
                  >
                    {properties.map((p) => {
                      const isChecked = selectedPropertyIds.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            fontSize: "var(--text-sm)",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                onSelectedPropertiesChange([...selectedPropertyIds, p.id]);
                              } else {
                                onSelectedPropertiesChange(selectedPropertyIds.filter((id) => id !== p.id));
                              }
                            }}
                          />
                          <span>{p.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={
                    submitting ||
                    selectedPropertyIds.length === 0 ||
                    (addMode === "create" ? !staffPhone.trim() || !staffFullName.trim() : !emailOrPhone.trim())
                  }
                >
                  {submitting
                    ? "Đang xử lý..."
                    : addMode === "create"
                      ? "Tạo tài khoản & Phân quyền"
                      : "Xác nhận phân quyền"}
                </button>
              </div>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}
