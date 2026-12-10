"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowsCounterClockwise, ClockCounterClockwise, PaperPlaneRight, Sparkle } from "@phosphor-icons/react";
import { AppHeader } from "../../components/layout/app-header";
import { AiAuditModal } from "../../components/ai-assistant/ai-audit-modal";
import { AiMessageList } from "../../components/ai-assistant/ai-message-list";
import type { AiActionDraftDto } from "../../modules/ai/ai-agent.service";
import {
  OWNER_TEMPLATE_CATEGORIES,
  TENANT_TEMPLATE_CATEGORIES,
} from "../../components/ai-assistant/ai-templates";
import {
  INITIAL_OWNER_SUGGESTIONS,
  INITIAL_TENANT_SUGGESTIONS,
  type ChatItem,
} from "../../components/ai-assistant/ai-types";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";

function buildInitialMessage(tenant: boolean, name?: string): ChatItem {
  return {
    id: "init",
    role: "model",
    text: tenant
      ? `**Xin chào ${name || "bạn"}! Tôi là Trợ lý AI Cư dân HManagers.**\n\nTôi được kết nối để hỗ trợ bạn tra cứu chi tiết hóa đơn phòng thuê, chỉ số điện nước, giải đáp nội quy an ninh nhà trọ, hướng dẫn báo sự cố sửa chữa và hỗ trợ thủ tục khai báo tạm trú CT01.\n\nBạn có thể nhấp vào một trong các câu hỏi mẫu ở cột bên trái hoặc tự do gõ câu hỏi của mình!`
      : "**Xin chào! Tôi là Trợ lý AI Vận hành Nhà trọ.**\n\nTôi được kết nối trực tiếp với hệ thống quản lý để cung cấp câu trả lời chính xác theo thời gian thực về phòng trọ, khách thuê, hợp đồng, hóa đơn và doanh thu.\n\nBạn có thể nhấp vào một trong các câu hỏi mẫu ở cột bên trái hoặc tự do gõ câu hỏi của mình!",
    suggestions: tenant ? INITIAL_TENANT_SUGGESTIONS : INITIAL_OWNER_SUGGESTIONS.slice(0, 3),
    timestamp: new Date(),
  };
}

export default function AiAssistantPage() {
  const { user } = useAuth();
  const isTenant = user?.role === "tenant";
  const categories = isTenant ? TENANT_TEMPLATE_CATEGORIES : OWNER_TEMPLATE_CATEGORIES;

  const [messages, setMessages] = useState<ChatItem[]>([buildInitialMessage(false)]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAuditModal, setShowAuditModal] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === "init"
        ? [buildInitialMessage(isTenant, user?.fullName ?? undefined)]
        : prev,
    );
  }, [isTenant, user?.fullName]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || isLoading) return;

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: "user", text: query, timestamp: new Date() },
    ]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== "init")
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await apiClient<{
        reply: string;
        toolsUsed: string[];
        suggestions: string[];
        actionDraft?: AiActionDraftDto;
      }>("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message: query, history }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: "model",
          text: res.reply,
          toolsUsed: res.toolsUsed,
          suggestions: res.suggestions,
          actionDraft: res.actionDraft,
          timestamp: new Date(),
        },
      ]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "model",
          text: `⚠️ **Không thể xử lý yêu cầu lúc này:** ${err instanceof Error ? err.message : "Đã xảy ra lỗi kết nối."}\nVui lòng thử lại.`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([
      {
        id: "reset",
        role: "model",
        text: "Cuộc trò chuyện đã được làm mới. Hãy nhập câu hỏi để bắt đầu!",
        suggestions: isTenant ? INITIAL_TENANT_SUGGESTIONS : INITIAL_OWNER_SUGGESTIONS.slice(0, 3),
        timestamp: new Date(),
      },
    ]);
  };

  const handleDraftUpdated = (updated: AiActionDraftDto) => {
    setMessages((prev) =>
      prev.map((m) => (m.actionDraft?.id === updated.id ? { ...m, actionDraft: updated } : m)),
    );
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="main-container" style={{ paddingBottom: 40 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "var(--radius-lg, 12px)",
                background: "linear-gradient(135deg, #D2C3F6 0%, #A384F5 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#151026",
                boxShadow: "0 4px 14px rgba(210, 195, 246, 0.45)",
              }}
            >
              <Sparkle size={22} weight="fill" />
            </div>
            <div>
              <h1 style={{ fontSize: "1.45rem", fontWeight: 800, margin: 0, color: "var(--color-fg)" }}>
                {isTenant ? "Trợ lý AI Cư dân" : "Trợ lý AI Quản lý Nhà trọ"}
              </h1>
              <p style={{ margin: "2px 0 0", fontSize: "0.85rem", color: "var(--color-fg-3)" }}>
                {isTenant
                  ? "Hỗ trợ 24/7 về hóa đơn phòng, chỉ số điện nước, nội quy nhà trọ, báo sự cố và thủ tục tạm trú"
                  : "Truy vấn ngôn ngữ tự nhiên kết hợp Gemini Function Calling & trích xuất dữ liệu vận hành thời gian thực"}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {!isTenant && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowAuditModal(true)}
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.85rem" }}
              >
                <ClockCounterClockwise size={16} />
                <span>Nhật ký AI Agent</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: "rgba(210, 195, 246, 0.08)",
                border: "1px solid rgba(210, 195, 246, 0.22)",
                color: "var(--color-fg-2)",
                padding: "8px 14px",
                borderRadius: "var(--radius-md, 8px)",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
              }}
            >
              <ArrowsCounterClockwise size={16} />
              <span>Làm mới hội thoại</span>
            </button>
          </div>
        </div>

        <div className="ai-workspace-grid">
          <div
            style={{
              background: "var(--color-chat-window-bg, var(--color-surface))",
              backdropFilter: "blur(20px) saturate(180%)",
              WebkitBackdropFilter: "blur(20px) saturate(180%)",
              border: "1px solid var(--color-glass-border)",
              borderRadius: "var(--radius-xl, 16px)",
              boxShadow: "var(--shadow-glass)",
              padding: 16,
              display: "flex",
              flexDirection: "column",
              overflowY: "auto",
              gap: 16,
            }}
          >
            <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--color-fg-2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Mẫu câu hỏi nhanh
            </div>

            {categories.map((cat, cIdx) => {
              const IconComp = cat.icon;
              return (
                <div key={cIdx} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.82rem", fontWeight: 600, color: "var(--color-primary)" }}>
                    <IconComp size={15} weight="bold" />
                    <span>{cat.label}</span>
                  </div>
                  {cat.queries.map((q, qIdx) => (
                    <button
                      key={qIdx}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void handleSend(q)}
                      style={{
                        background: "var(--color-chat-chip-bg)",
                        border: "1px solid var(--color-chat-chip-border)",
                        color: "var(--color-fg-2)",
                        padding: "8px 10px",
                        borderRadius: "var(--radius-md, 8px)",
                        fontSize: "0.82rem",
                        textAlign: "left",
                        cursor: isLoading ? "not-allowed" : "pointer",
                        lineHeight: 1.4,
                        transition: "all 0.15s ease",
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          <div
            style={{
              background: "var(--color-chat-window-bg, var(--color-surface))",
              backdropFilter: "blur(20px) saturate(180%)",
              WebkitBackdropFilter: "blur(20px) saturate(180%)",
              border: "1px solid var(--color-glass-border)",
              borderRadius: "var(--radius-xl, 16px)",
              boxShadow: "var(--shadow-glass)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <AiMessageList
              messages={messages}
              isLoading={isLoading}
              copiedId={copiedId}
              onCopy={handleCopy}
              onSendSuggestion={(sug) => void handleSend(sug)}
              onDraftUpdated={handleDraftUpdated}
              messagesEndRef={messagesEndRef}
              variant="full"
            />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "16px 20px",
                borderTop: "1px solid var(--color-border)",
                background: "var(--color-chat-input-bar-bg)",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              }}
            >
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={
                  isTenant
                    ? "Hỏi về hóa đơn phòng của bạn, chỉ số điện nước, nội quy, báo sự cố, tạm trú..."
                    : "Hỏi bất kỳ điều gì: phòng nào nợ tiền, hợp đồng nào sắp hết hạn, tổng doanh thu..."
                }
                disabled={isLoading}
                style={{
                  flex: 1,
                  background: "var(--color-input-bg)",
                  border: "1px solid var(--color-input-border)",
                  borderRadius: "var(--radius-lg, 10px)",
                  padding: "12px 16px",
                  fontSize: "0.95rem",
                  color: "var(--color-fg)",
                  outline: "none",
                }}
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                style={{
                  background: !inputMessage.trim() || isLoading ? "var(--color-border)" : "var(--color-primary)",
                  color: !inputMessage.trim() || isLoading ? "var(--color-fg-3)" : "var(--color-on-primary)",
                  border: "none",
                  borderRadius: "var(--radius-lg, 10px)",
                  padding: "12px 20px",
                  fontWeight: 700,
                  fontSize: "0.92rem",
                  cursor: !inputMessage.trim() || isLoading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  boxShadow: !inputMessage.trim() || isLoading ? "none" : "0 4px 14px var(--color-primary-glow)",
                  transition: "all 0.18s ease",
                }}
              >
                <span>Gửi</span>
                <PaperPlaneRight size={18} weight="fill" />
              </button>
            </form>
          </div>
        </div>
      </main>
      {showAuditModal && <AiAuditModal onClose={() => setShowAuditModal(false)} />}
    </div>
  );
}
