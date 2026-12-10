"use client";

import { useEffect, useState } from "react";
import { ClockCounterClockwise, X } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { AiActionLogDto } from "../../modules/ai/ai-agent.service";

type Props = {
  onClose: () => void;
};

const EVENT_COLORS: Record<string, { bg: string; fg: string; label: string }> = {
  proposed: { bg: "rgba(59,130,246,0.12)", fg: "#2563eb", label: "Đã tạo nháp" },
  approved: { bg: "rgba(16,185,129,0.12)", fg: "#059669", label: "Đã duyệt" },
  executed: { bg: "rgba(16,185,129,0.18)", fg: "#047857", label: "Đã thực thi" },
  rejected: { bg: "rgba(239,68,68,0.12)", fg: "#dc2626", label: "Từ chối" },
  failed: { bg: "rgba(239,68,68,0.18)", fg: "#b91c1c", label: "Lỗi" },
};

export function AiAuditModal({ onClose }: Props) {
  const [logs, setLogs] = useState<AiActionLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiClient<{ logs: AiActionLogDto[] }>("/api/ai/actions")
      .then((res) => {
        if (active) setLogs(res.logs ?? []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Không tải được nhật ký.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-audit-modal-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(15, 23, 42, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: "100%", maxWidth: 680, maxHeight: "82vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ClockCounterClockwise size={20} style={{ color: "var(--color-primary)" }} />
            <h2 id="ai-audit-modal-title" style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700 }}>
              Nhật ký hành động AI Agent
            </h2>
          </div>
          <button
            type="button"
            className="btn-secondary"
            aria-label="Đóng nhật ký AI Agent"
            onClick={onClose}
            style={{ padding: "6px 10px" }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
          {loading && <p style={{ fontSize: "0.875rem", color: "var(--color-fg-3)" }}>Đang tải nhật ký...</p>}
          {error && <p style={{ fontSize: "0.875rem", color: "#dc2626" }}>{error}</p>}
          {!loading && !error && logs.length === 0 && (
            <p style={{ fontSize: "0.875rem", color: "var(--color-fg-3)" }}>
              Chưa có tác vụ ghi nào được AI đề xuất hoặc thực thi.
            </p>
          )}
          {logs.map((log) => {
            const badge = EVENT_COLORS[log.event] ?? {
              bg: "var(--color-surface-subtle)",
              fg: "var(--color-fg-2)",
              label: log.event,
            };
            return (
              <div
                key={log.id}
                style={{
                  border: "1px solid var(--color-border-soft)",
                  borderRadius: 10,
                  padding: "10px 12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--color-fg)" }}>
                    {log.actionType}
                  </span>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: badge.bg,
                      color: badge.fg,
                    }}
                  >
                    {badge.label}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--color-fg-2)" }}>{log.detail}</p>
                <span style={{ fontSize: "0.74rem", color: "var(--color-fg-3)" }}>
                  {new Date(log.createdAt).toLocaleString("vi-VN")}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
