"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { BellRinging, CheckCircle } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { NotificationPreferenceDto } from "../../modules/notifications/reminder.service";

type NotifPrefs = {
  invoice: boolean;
  maintenance: boolean;
  payment: boolean;
  system: boolean;
};

const PREF_ROWS: Array<{ key: keyof NotifPrefs; title: string; desc: string }> = [
  {
    key: "invoice",
    title: "Hóa đơn tiền phòng & Dịch vụ",
    desc: "Nhận thông báo khi có hóa đơn mới phát hành hoặc nhắc nhở trước hạn thanh toán.",
  },
  {
    key: "maintenance",
    title: "Báo hỏng & Sự cố thiết bị",
    desc: "Cập nhật tiến độ xử lý và phản hồi khi có yêu cầu sửa chữa điện, nước, phòng trọ.",
  },
  {
    key: "payment",
    title: "Xác nhận giao dịch thanh toán",
    desc: "Thông báo tức thì khi tiền nộp phòng được xác nhận và ghi nhận vào hệ thống.",
  },
  {
    key: "system",
    title: "Thông báo quản trị & Lịch định kỳ",
    desc: "Lời nhắc ghi nhận chỉ số điện nước cuối tháng và thông tin vận hành từ ban quản lý.",
  },
];

export function ProfileNotificationsTab() {
  const [prefs, setPrefs] = useState<NotifPrefs>({
    invoice: true,
    maintenance: true,
    payment: true,
    system: true,
  });
  const [ready, setReady] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [channelPrefs, setChannelPrefs] = useState<Omit<NotificationPreferenceDto, "userId">>({
    emailEnabled: true,
    zaloEnabled: false,
    inAppEnabled: true,
    zaloPhone: "",
    overdueDaysThreshold: 3,
    contractExpiryDaysThreshold: 30,
  });
  const [savingChannels, setSavingChannels] = useState(false);
  const [channelError, setChannelError] = useState<string | null>(null);

  useEffect(() => {
    void apiClient<{ preferences: NotificationPreferenceDto }>("/api/notifications/preferences")
      .then((res) => {
        if (res.preferences) {
          setChannelPrefs({
            emailEnabled: res.preferences.emailEnabled,
            zaloEnabled: res.preferences.zaloEnabled,
            inAppEnabled: res.preferences.inAppEnabled,
            zaloPhone: res.preferences.zaloPhone || "",
            overdueDaysThreshold: res.preferences.overdueDaysThreshold,
            contractExpiryDaysThreshold: res.preferences.contractExpiryDaysThreshold,
          });
        }
      })
      .catch(() => undefined);
  }, []);

  const handleSaveChannelPrefs = async () => {
    try {
      setSavingChannels(true);
      setChannelError(null);
      await apiClient("/api/notifications/preferences", {
        method: "PUT",
        body: JSON.stringify({
          ...channelPrefs,
          zaloPhone: channelPrefs.zaloPhone?.trim() || null,
        }),
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setChannelError(err instanceof Error ? err.message : "Không thể lưu kênh nhận thông báo.");
    } finally {
      setSavingChannels(false);
    }
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("hm_notif_prefs");
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<NotifPrefs>;
        setPrefs((prev) => ({
          invoice: typeof parsed.invoice === "boolean" ? parsed.invoice : prev.invoice,
          maintenance: typeof parsed.maintenance === "boolean" ? parsed.maintenance : prev.maintenance,
          payment: typeof parsed.payment === "boolean" ? parsed.payment : prev.payment,
          system: typeof parsed.system === "boolean" ? parsed.system : prev.system,
        }));
      }
    } catch {
      // Ignore storage errors
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem("hm_notif_prefs", JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [ready, prefs]);

  const handleToggle = (key: keyof NotifPrefs) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Cấu hình nhận thông báo</div>
          <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
            Lựa chọn các loại thông báo tự động xuất hiện trên biểu tượng chuông hệ thống.
          </div>
        </div>
        <AnimatePresence>
          {savedToast && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ fontSize: 11.5, color: "var(--color-success)", display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              <CheckCircle size={14} weight="fill" /> Đã lưu tùy chọn
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="card-body" style={{ display: "grid", gap: 14 }}>
        {PREF_ROWS.map((row) => (
          <div
            key={row.key}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 16px",
              background: "var(--color-surface-2)",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              gap: 16,
            }}
          >
            <div>
              <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-fg)" }}>
                {row.title}
              </div>
              <div style={{ fontSize: 12, color: "var(--color-fg-3)", marginTop: 2 }}>{row.desc}</div>
            </div>
            <label className="profile-switch">
              <input
                type="checkbox"
                checked={prefs[row.key]}
                onChange={() => handleToggle(row.key)}
              />
              <span className="profile-switch-slider" />
            </label>
          </div>
        ))}

        {/* Delivery Channels (Email / Zalo ZNS / In-App) */}
        <div style={{ borderTop: "1px dashed var(--color-border)", paddingTop: 14, display: "grid", gap: 10 }}>
          <div style={{ fontSize: "var(--text-sm)", fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
            <BellRinging size={16} style={{ color: "var(--color-primary)" }} />
            Kênh nhận nhắc nợ &amp; cảnh báo hạn hợp đồng
          </div>
          {channelError && <div className="alert-error" role="alert" style={{ fontSize: "var(--text-xs)" }}>{channelError}</div>}

          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: "var(--text-xs)" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input type="checkbox" checked={channelPrefs.inAppEnabled} onChange={(e) => setChannelPrefs((p) => ({ ...p, inAppEnabled: e.target.checked }))} />
              Thông báo trong ứng dụng
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input type="checkbox" checked={channelPrefs.emailEnabled} onChange={(e) => setChannelPrefs((p) => ({ ...p, emailEnabled: e.target.checked }))} />
              Email (SMTP / Resend)
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input type="checkbox" checked={channelPrefs.zaloEnabled} onChange={(e) => setChannelPrefs((p) => ({ ...p, zaloEnabled: e.target.checked }))} />
              Zalo ZNS (Official Account)
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8 }}>
            <div>
              <label className="field-label" htmlFor="pref-zalo-phone">Số ĐT nhận Zalo ZNS</label>
              <input id="pref-zalo-phone" type="tel" className="input-field" placeholder="VD: 0912345678" value={channelPrefs.zaloPhone || ""} onChange={(e) => setChannelPrefs((p) => ({ ...p, zaloPhone: e.target.value }))} />
            </div>
            <div>
              <label className="field-label" htmlFor="pref-overdue">Nhắc quá hạn sau (ngày)</label>
              <input id="pref-overdue" type="number" min={1} max={90} className="input-field" value={channelPrefs.overdueDaysThreshold} onChange={(e) => setChannelPrefs((p) => ({ ...p, overdueDaysThreshold: Number(e.target.value) }))} />
            </div>
            <div>
              <label className="field-label" htmlFor="pref-expiry">Cảnh báo HĐ trước (ngày)</label>
              <input id="pref-expiry" type="number" min={1} max={180} className="input-field" value={channelPrefs.contractExpiryDaysThreshold} onChange={(e) => setChannelPrefs((p) => ({ ...p, contractExpiryDaysThreshold: Number(e.target.value) }))} />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="button" className="btn-primary" style={{ fontSize: "var(--text-xs)" }} disabled={savingChannels} onClick={() => void handleSaveChannelPrefs()}>
              {savingChannels ? "Đang lưu..." : "Lưu kênh nhận thông báo"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
