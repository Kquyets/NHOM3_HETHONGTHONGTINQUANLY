"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Buildings,
  CalendarBlank,
  EnvelopeSimple,
  House,
  LockSimple,
  Phone,
  ShieldCheck,
  User,
} from "@phosphor-icons/react";
import { AppHeader } from "../../components/layout/app-header";
import { ProfileInfoTab } from "../../components/profile/profile-info-tab";
import { ProfileNotificationsTab } from "../../components/profile/profile-notifications-tab";
import { ProfilePasswordTab } from "../../components/profile/profile-password-tab";
import { ProfilePermissionsTab } from "../../components/profile/profile-permissions-tab";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import type { ProfileData } from "../../modules/profile/profile.service";
import { formatPhoneNumber } from "../../utils/format";

type TabKey = "info" | "password" | "notifications" | "permissions";

export default function ProfilePage() {
  const { user, isLoading: authLoading, refreshProfile } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabKey>("info");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);
  const [infoSuccess, setInfoSuccess] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient<{ profile: ProfileData }>("/api/profile");
      setProfile(res.profile);
      setFullName(res.profile.fullName || "");
      setPhone(res.profile.phone || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải thông tin hồ sơ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      void loadProfile();
    }
  }, [user, loadProfile]);

  const handleUpdateInfo = async (e: FormEvent) => {
    e.preventDefault();
    setInfoError(null);
    setInfoSuccess(false);

    try {
      setSavingInfo(true);
      const res = await apiClient<{ profile: ProfileData }>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({
          fullName: fullName.trim() || undefined,
          phone: phone.trim() || undefined,
        }),
      });
      setProfile(res.profile);
      setInfoSuccess(true);
      await refreshProfile();
      setTimeout(() => setInfoSuccess(false), 3000);
    } catch (err) {
      setInfoError(err instanceof Error ? err.message : "Cập nhật hồ sơ thất bại.");
    } finally {
      setSavingInfo(false);
    }
  };

  if (authLoading || (loading && !profile)) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="main-container" style={{ maxWidth: 1040, margin: "0 auto", padding: "var(--space-3) var(--space-2)" }}>
          <div style={{ display: "grid", gap: "var(--space-3)" }}>
            <div className="skeleton" style={{ height: 140, borderRadius: "var(--radius-lg)" }} />
            <div className="card skeleton" style={{ height: 380, borderRadius: "var(--radius-lg)" }} />
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="main-container" style={{ maxWidth: 1040, margin: "0 auto", padding: "var(--space-3) var(--space-2)" }}>
          <div className="alert-error" role="alert">
            {error}
          </div>
        </main>
      </div>
    );
  }

  const roleText =
    profile?.role === "owner"
      ? "Chủ nhà"
      : profile?.role === "manager"
        ? "Quản lý tòa nhà"
        : "Khách cư dân";

  const roleBadgeStyle = {
    owner: {
      bg: "rgba(59, 130, 246, 0.12)",
      text: "var(--color-primary)",
      border: "rgba(59, 130, 246, 0.25)",
      icon: Buildings,
    },
    manager: {
      bg: "rgba(14, 165, 233, 0.12)",
      text: "#0284c7",
      border: "rgba(14, 165, 233, 0.25)",
      icon: ShieldCheck,
    },
    tenant: {
      bg: "rgba(16, 185, 129, 0.12)",
      text: "var(--color-success)",
      border: "rgba(16, 185, 129, 0.25)",
      icon: House,
    },
  }[profile?.role || "tenant"];

  const RoleBadgeIcon = roleBadgeStyle.icon;

  const tabs: Array<{ key: TabKey; label: string; Icon: React.ElementType }> = [
    { key: "info", label: "Thông tin cá nhân", Icon: User },
    { key: "password", label: "Bảo mật & Đổi mật khẩu", Icon: LockSimple },
    { key: "notifications", label: "Tùy chọn thông báo", Icon: Bell },
    { key: "permissions", label: "Quyền hạn vai trò", Icon: ShieldCheck },
  ];

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="main-container" style={{ maxWidth: 1040, margin: "0 auto", padding: "var(--space-3) var(--space-2)" }}>
        <div style={{ marginBottom: "var(--space-3)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>
            <span>Tài khoản</span>
            <span>/</span>
            <span style={{ color: "var(--color-fg)" }}>Cài đặt hồ sơ</span>
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-2xl)", fontWeight: 700, margin: 0, letterSpacing: "var(--tracking-tight)" }}>
            Cài đặt tài khoản
          </h1>
          <p className="text-muted" style={{ fontSize: "var(--text-sm)", margin: "4px 0 0" }}>
            Quản lý thông tin định danh cá nhân, bảo mật đăng nhập và cấu hình nhận thông báo.
          </p>
        </div>

        <div
          className="card"
          style={{
            padding: "20px 24px",
            marginBottom: "var(--space-3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, minWidth: 260 }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: "50%",
                background: "var(--color-surface-2)",
                border: "1px solid var(--color-border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                fontWeight: 700,
                fontFamily: "var(--font-display)",
                color: "var(--color-primary)",
                flexShrink: 0,
              }}
            >
              {profile?.fullName ? profile.fullName.charAt(0).toUpperCase() : <User size={28} />}
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                <span style={{ fontSize: "var(--text-lg)", fontWeight: 700, color: "var(--color-fg)" }}>
                  {profile?.fullName || profile?.email}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: "var(--radius-full)",
                    background: roleBadgeStyle.bg,
                    color: roleBadgeStyle.text,
                    border: `1px solid ${roleBadgeStyle.border}`,
                  }}
                >
                  <RoleBadgeIcon size={13} weight="bold" />
                  {roleText}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: "var(--text-xs)", color: "var(--color-fg-3)", flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <EnvelopeSimple size={13} /> {profile?.email}
                </span>
                {profile?.phone && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Phone size={13} /> {formatPhoneNumber(profile.phone)}
                  </span>
                )}
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <CalendarBlank size={13} /> Gia nhập:{" "}
                  {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("vi-VN") : "—"}
                </span>
              </div>
            </div>
          </div>

          <div>
            <Link
              href={profile?.role === "tenant" ? "/" : "/dashboard"}
              className="btn-secondary"
              style={{ fontSize: "var(--text-xs)", display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <span>{profile?.role === "tenant" ? "Cổng Khách Thuê" : "Bảng Tổng Quan"}</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            borderBottom: "1px solid var(--color-border)",
            marginBottom: "var(--space-3)",
            gap: 8,
            overflowX: "auto",
          }}
        >
          {tabs.map(({ key, label, Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                style={{
                  background: "none",
                  border: "none",
                  borderBottom: active ? "2px solid var(--color-primary)" : "2px solid transparent",
                  color: active ? "var(--color-fg)" : "var(--color-fg-3)",
                  fontWeight: active ? 600 : 500,
                  fontSize: "var(--text-sm)",
                  padding: "8px 12px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: -1,
                  transition: "color 0.15s ease",
                  whiteSpace: "nowrap",
                }}
              >
                <Icon size={16} weight={active ? "bold" : "regular"} />
                {label}
              </button>
            );
          })}
        </div>

        {activeTab === "info" && (
          <ProfileInfoTab
            profile={profile}
            fullName={fullName}
            phone={phone}
            savingInfo={savingInfo}
            infoSuccess={infoSuccess}
            infoError={infoError}
            onFullNameChange={setFullName}
            onPhoneChange={setPhone}
            onSubmit={handleUpdateInfo}
          />
        )}
        {activeTab === "password" && <ProfilePasswordTab />}
        {activeTab === "notifications" && <ProfileNotificationsTab />}
        {activeTab === "permissions" && (
          <ProfilePermissionsTab
            role={profile?.role || "tenant"}
            roleText={roleText}
            roleBadgeStyle={roleBadgeStyle}
            RoleBadgeIcon={RoleBadgeIcon}
          />
        )}
      </main>
    </div>
  );
}
