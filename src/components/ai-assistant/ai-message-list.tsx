"use client";

import type { RefObject } from "react";
import { Check, Copy, Sparkle } from "@phosphor-icons/react";
import type { AiActionDraftDto } from "../../modules/ai/ai-agent.service";
import { AiDraftCard } from "./ai-draft-card";
import { AiMarkdown } from "./ai-markdown";
import type { ChatItem } from "./ai-types";

type AiMessageListProps = {
  messages: ChatItem[];
  isLoading: boolean;
  copiedId: string | null;
  onCopy: (text: string, id: string) => void;
  onSendSuggestion: (suggestion: string) => void;
  onDraftUpdated?: (draft: AiActionDraftDto) => void;
  messagesEndRef: RefObject<HTMLDivElement | null>;
  variant?: "compact" | "full";
};

export function AiMessageList({
  messages,
  isLoading,
  copiedId,
  onCopy,
  onSendSuggestion,
  onDraftUpdated,
  messagesEndRef,
  variant = "full",
}: AiMessageListProps) {
  const isCompact = variant === "compact";

  return (
    <div
      style={{
        flex: 1,
        overflowY: "auto",
        padding: isCompact ? "16px" : "20px 24px",
        display: "flex",
        flexDirection: "column",
        gap: isCompact ? "14px" : "18px",
        background: "var(--color-chat-scroll-bg)",
      }}
    >
      {messages.map((m) => {
        const isUser = m.role === "user";
        return (
          <div
            key={m.id}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: isUser ? "flex-end" : "flex-start",
            }}
          >
            <div
              style={{
                maxWidth: isCompact ? "88%" : "85%",
                padding: isUser
                  ? isCompact
                    ? "10px 14px"
                    : "12px 18px"
                  : isCompact
                    ? "12px 16px"
                    : "16px 20px",
                borderRadius: isUser
                  ? isCompact
                    ? "16px 16px 4px 16px"
                    : "18px 18px 4px 18px"
                  : isCompact
                    ? "16px 16px 16px 4px"
                    : "18px 18px 18px 4px",
                background: isUser
                  ? "var(--color-chat-bubble-user-bg)"
                  : "var(--color-chat-bubble-ai-bg)",
                color: isUser
                  ? "var(--color-chat-bubble-user-fg)"
                  : "var(--color-chat-bubble-ai-fg)",
                fontWeight: isUser ? 500 : 400,
                border: isUser
                  ? "1px solid rgba(255, 255, 255, 0.4)"
                  : "1px solid var(--color-chat-bubble-ai-border)",
                backdropFilter: isUser ? undefined : "blur(12px)",
                WebkitBackdropFilter: isUser ? undefined : "blur(12px)",
                boxShadow: isUser
                  ? "0 4px 14px rgba(210, 195, 246, 0.3)"
                  : isCompact
                    ? "0 4px 16px rgba(0, 0, 0, 0.15), inset 0 1px 1px rgba(255, 255, 255, 0.1)"
                    : "var(--shadow-sm)",
                wordBreak: "break-word",
              }}
            >
              {isUser ? (
                <p
                  style={{
                    margin: 0,
                    fontSize: isCompact ? "0.9rem" : "0.95rem",
                    lineHeight: isCompact ? 1.45 : 1.5,
                  }}
                >
                  {m.text}
                </p>
              ) : (
                <div>
                  <AiMarkdown content={m.text} size={variant} />
                  {m.actionDraft && (
                    <AiDraftCard
                      draft={m.actionDraft}
                      compact={isCompact}
                      onDraftUpdated={onDraftUpdated}
                    />
                  )}
                  {m.toolsUsed && m.toolsUsed.length > 0 && (
                    <div
                      style={{
                        marginTop: isCompact ? 8 : 12,
                        paddingTop: isCompact ? 6 : 8,
                        borderTop: "1px solid var(--color-border-soft)",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: isCompact ? "0.72rem" : "0.78rem",
                        color: "var(--color-fg-3)",
                      }}
                    >
                      <Sparkle size={isCompact ? 12 : 13} weight="fill" color="var(--color-primary)" />
                      <span>
                        {isCompact ? "Tra cứu qua: " : "Công cụ đã gọi: "}
                        <strong style={{ color: isCompact ? undefined : "var(--color-primary)" }}>
                          {m.toolsUsed.join(", ")}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!isUser && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: isCompact ? 6 : 10,
                  marginTop: isCompact ? 4 : 6,
                  paddingLeft: 4,
                }}
              >
                <button
                  type="button"
                  onClick={() => onCopy(m.text, m.id)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--color-fg-3)",
                    fontSize: isCompact ? "0.72rem" : "0.76rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    padding: isCompact ? "2px 4px" : 0,
                  }}
                >
                  {copiedId === m.id ? (
                    <>
                      <Check size={isCompact ? 12 : 14} color="#10b981" />
                      <span style={{ color: "#10b981" }}>
                        {isCompact ? "Đã chép" : "Đã sao chép"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy size={isCompact ? 12 : 14} />
                      <span>{isCompact ? "Sao chép" : "Sao chép kết quả"}</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {!isUser && m.suggestions && m.suggestions.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: isCompact ? "6px" : "8px",
                  marginTop: isCompact ? "8px" : "10px",
                  maxWidth: isCompact ? "100%" : "85%",
                }}
              >
                {m.suggestions.map((sug, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSendSuggestion(sug)}
                    style={{
                      background: "var(--color-chat-chip-bg)",
                      border: "1px solid var(--color-chat-chip-border)",
                      color: "var(--color-chat-chip-fg)",
                      backdropFilter: "blur(6px)",
                      WebkitBackdropFilter: "blur(6px)",
                      borderRadius: isCompact ? "14px" : "16px",
                      padding: isCompact ? "5px 11px" : "6px 14px",
                      fontSize: isCompact ? "0.78rem" : "0.82rem",
                      fontWeight: 500,
                      cursor: isLoading ? "not-allowed" : "pointer",
                      textAlign: "left",
                      transition: "all 0.18s ease",
                    }}
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {isLoading && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: isCompact ? 8 : 10,
            padding: isCompact ? "8px 12px" : "10px 14px",
          }}
        >
          <div
            style={{
              width: isCompact ? 24 : 28,
              height: isCompact ? 24 : 28,
              borderRadius: "50%",
              background: isCompact ? "var(--color-chat-chip-bg)" : "var(--color-primary-light)",
              border: "1px solid var(--color-chat-chip-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkle size={isCompact ? 14 : 16} className="animate-spin" color="var(--color-primary)" />
          </div>
          <span style={{ fontSize: isCompact ? "0.82rem" : "0.88rem", color: "var(--color-fg-3)" }}>
            AI đang trích xuất dữ liệu &amp; soạn câu trả lời...
          </span>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
}
