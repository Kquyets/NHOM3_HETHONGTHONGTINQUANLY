"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { BellRinging, CheckCircle, Play, WarningCircle, X } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type {
  ReminderLogDto,
  RunRemindersSummary,
} from "../../modules/notifications/reminder.service";

export function ReminderLogsModal({ onClose }: { onClose: () => void }) {
  const [logs, setLogs] = useState<ReminderLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [overdueDays, setOverdueDays] = useState(3);
  const [expiryDays, setExpiryDays] = useState(30);
  const [summaryMsg, setSummaryMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient<{ logs: ReminderLogDto[] }>("/api/reminders/logs");
      setLogs(res.logs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải nhật ký nhắc nợ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleRunNow = async () => {
    try {
      setRunning(true);
      setError(null);
      setSummaryMsg(null);
      const res = await apiClient<{ summary: RunRemindersSummary }>("/api/reminders/run", {
        method: "POST",
        body: JSON.stringify({
          overdueDaysThreshold: overdueDays,
          contractExpiryDaysThreshold: expiryDays,
        }),
      });
      const s = res.summary;
      setSummaryMsg(
        `Đã quét ${s.overdueInvoicesMatched} hóa đơn quá hạn (>=${s.overdueDaysThreshold} ngày) & ${s.expiringContractsMatched} hợp đồng sắp hết hạn (<=${s.contractExpiryDaysThreshold} ngày): ${s.sentCount} gửi thành công, ${s.failedCount} lỗi.`,
      );
      await loadLogs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chạy nhắc tự động thất bại.");
    } finally {
      setRunning(false);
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
      aria-labelledby="reminder-logs-modal-title"
    >
      <motion.div
        className="card"
        style={{ maxWidth: 780, width: "100%", maxHeight: "90vh", overflowY: "auto", padding: "20px 22px" }}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div>
            <h2 id="reminder-logs-modal-title" style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <BellRinging size={20} style={{ color: "var(--color-primary)" }} />
              Nhắc nợ &amp; Cảnh báo hạn hợp đồng tự động
            </h2>
            <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: "4px 0 0" }}>
              Gửi qua Email / Zalo ZNS / Ứng dụng theo tùy chọn khách thuê và ghi lại đầy đủ trạng thái gửi.
            </p>
          </div>
          <button type="button" className="btn-ghost" style={{ padding: 6 }} onClick={onClose} aria-label="Đóng">
            <X size={15} />
          </button>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 12, padding: 12, background: "var(--color-surface)", borderRadius: 10, border: "1px solid var(--color-border)" }}>
          <div>
            <label className="field-label" htmlFor="rem-overdue">HĐ quá hạn (ngày)</label>
            <input id="rem-overdue" type="number" min={1} max={90} className="input-field" style={{ width: 110 }} value={overdueDays} onChange={(e) => setOverdueDays(Number(e.target.value))} />
          </div>
          <div>
            <label className="field-label" htmlFor="rem-expiry">Hạn HĐ còn (ngày)</label>
            <input id="rem-expiry" type="number" min={1} max={180} className="input-field" style={{ width: 110 }} value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))} />
          </div>
          <button type="button" className="btn-primary" disabled={running} onClick={() => void handleRunNow()}>
            <Play size={14} weight="fill" /> {running ? "Đang quét & gửi..." : "Chạy nhắc tự động ngay"}
          </button>
        </div>

        {error && <div className="alert-error" role="alert" style={{ marginBottom: 10, fontSize: "var(--text-xs)" }}>{error}</div>}
        {summaryMsg && (
          <div style={{ padding: "8px 12px", borderRadius: 8, background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)", color: "#047857", fontSize: "var(--text-xs)", marginBottom: 10, display: "flex", gap: 6, alignItems: "center" }}>
            <CheckCircle size={15} weight="fill" /> <span>{summaryMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="skeleton" style={{ height: 120 }} />
        ) : logs.length === 0 ? (
          <p className="text-muted" style={{ textAlign: "center", padding: 24, fontSize: "var(--text-xs)" }}>
            Chưa có lịch sử gửi nhắc nợ tự động nào.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loại / Kênh</th>
                  <th>Người nhận</th>
                  <th>Nội dung</th>
                  <th>Trạng thái</th>
                  <th>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: "var(--text-xs)" }}>
                        {log.reminderType === "overdue_invoice" ? "Nhắc nợ HĐ" : "Sắp hết hạn HĐ"}
                      </div>
                      <span className="badge" style={{ fontSize: 10 }}>{log.channel.toUpperCase()}</span>
                    </td>
                    <td style={{ fontSize: "var(--text-xs)" }}>{log.recipientContact}</td>
                    <td style={{ fontSize: 11, maxWidth: 260 }}>
                      <div>{log.messagePreview}</div>
                      {log.errorMessage && (
                        <div style={{ color: "#dc2626", marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                          <WarningCircle size={12} /> {log.errorMessage}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={log.status === "sent" ? "badge ready" : "badge"} style={{ fontSize: 10, color: log.status === "failed" ? "#dc2626" : undefined }}>
                        {log.status === "sent" ? "Đã gửi" : "Lỗi"}
                      </span>
                    </td>
                    <td style={{ fontSize: 11 }}>{new Date(log.createdAt).toLocaleString("vi-VN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
