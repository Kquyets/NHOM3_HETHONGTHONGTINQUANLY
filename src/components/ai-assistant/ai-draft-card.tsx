"use client";

import { useState } from "react";
import { CheckCircle, ShieldCheck, XCircle } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { AiActionDraftDto } from "../../modules/ai/ai-agent.service";

type Props = {
  draft: AiActionDraftDto;
  compact?: boolean;
  onDraftUpdated?: (draft: AiActionDraftDto) => void;
};

export function AiDraftCard({ draft, compact = false, onDraftUpdated }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDecision = async (decision: "approve" | "reject") => {
    setBusy(true);
    setError(null);
    try {
      const updated = await apiClient<AiActionDraftDto>(
        `/api/ai/actions/${draft.id}/${decision}`,
        { method: "POST", body: decision === "reject" ? JSON.stringify({}) : undefined },
      );
      onDraftUpdated?.(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xử lý bản nháp.");
    } finally {
      setBusy(false);
    }
  };

  const isPending = draft.status === "pending_approval";
  const isExecuted = draft.status === "executed";
  const isRejected = draft.status === "rejected";

  return (
    <div
      style={{
        marginTop: compact ? 8 : 12,
        padding: compact ? "10px 12px" : "12px 14px",
        borderRadius: 12,
        border: `1px solid ${
          isExecuted
            ? "rgba(16,185,129,0.45)"
            : isRejected
              ? "rgba(239,68,68,0.35)"
              : "rgba(99,102,241,0.4)"
        }`,
        background: isExecuted
          ? "rgba(16,185,129,0.08)"
          : isRejected
            ? "rgba(239,68,68,0.06)"
            : "rgba(99,102,241,0.08)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.78rem", fontWeight: 700 }}>
          <ShieldCheck size={15} style={{ color: "var(--color-primary)" }} />
          <span>Xác nhận tác vụ AI</span>
        </div>
        <span
          style={{
            fontSize: "0.72rem",
            fontWeight: 700,
            padding: "2px 8px",
            borderRadius: 999,
            background: isExecuted
              ? "#10b981"
              : isRejected
                ? "#ef4444"
                : "#f59e0b",
            color: "#ffffff",
          }}
        >
          {isExecuted ? "Đã thực thi" : isRejected ? "Đã từ chối" : "Chờ duyệt"}
        </span>
      </div>

      <p style={{ margin: 0, fontSize: compact ? "0.78rem" : "0.84rem", color: "var(--color-fg-2)" }}>
        {draft.previewSummary}
      </p>

      {isExecuted && draft.executionResult && (
        <div style={{ fontSize: "0.76rem", color: "#059669", fontWeight: 600 }}>
          Kết quả thực thi: {JSON.stringify(draft.executionResult)}
        </div>
      )}

      {error && <p style={{ margin: 0, fontSize: "0.76rem", color: "#dc2626" }}>{error}</p>}

      {isPending && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 2 }}>
          <button
            type="button"
            className="btn-primary"
            disabled={busy}
            onClick={() => void handleDecision("approve")}
            style={{ padding: "6px 12px", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: 5 }}
          >
            <CheckCircle size={15} weight="bold" />
            <span>{busy ? "Đang thực thi..." : "Phê duyệt & Thực thi"}</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={busy}
            onClick={() => void handleDecision("reject")}
            style={{ padding: "6px 12px", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: 5 }}
          >
            <XCircle size={15} />
            <span>Từ chối</span>
          </button>
        </div>
      )}
    </div>
  );
}
