"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowsCounterClockwise,
  CaretDown,
  PaperPlaneRight,
  Robot,
  Sparkle,
} from "@phosphor-icons/react";
import { useAuth } from "../../lib/auth-context";
import { apiClient } from "../../lib/api-client";
import type { AiActionDraftDto } from "../../modules/ai/ai-agent.service";
import { AiMessageList } from "./ai-message-list";
import { INITIAL_OWNER_SUGGESTIONS, type ChatItem } from "./ai-types";

export function AiFloatingChat() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: "welcome",
      role: "model",
      text: "👋 **Xin chào! Tôi là Trợ lý AI Quản lý Nhà trọ.**\n\nTôi có thể giúp bạn tra cứu tình trạng phòng, hợp đồng, hóa đơn còn nợ và tổng hợp báo cáo doanh thu theo thời gian thực.\n\nHãy chọn câu hỏi nhanh bên dưới hoặc nhập câu hỏi của bạn!",
      suggestions: INITIAL_OWNER_SUGGESTIONS,
      timestamp: new Date(),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages]);

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText || inputMessage).trim();
    if (!textToSend || isLoading) return;

    const userMsg: ChatItem = {
      id: `user-${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== "welcome")
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await apiClient<{
        reply: string;
        toolsUsed: string[];
        suggestions: string[];
        actionDraft?: AiActionDraftDto;
      }>("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message: textToSend, history }),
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
          text: `⚠️ **Không thể xử lý yêu cầu lúc này:** ${err instanceof Error ? err.message : "Đã xảy ra lỗi kết nối."}\nVui lòng thử lại câu hỏi khác.`,
          suggestions: INITIAL_OWNER_SUGGESTIONS,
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
        id: "welcome-reset",
        role: "model",
        text: "Cuộc trò chuyện đã được làm mới. Bạn cần tra cứu thông tin gì về nhà trọ?",
        suggestions: INITIAL_OWNER_SUGGESTIONS,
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

  if (!user || (user.role !== "owner" && user.role !== "manager")) {
    return null;
  }

  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999 }}>
      {!isOpen && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            background: "var(--color-surface)",
            color: "var(--color-fg)",
            border: "1px solid var(--color-border)",
            borderRadius: 24,
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: "12.5px",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          }}
          title="Mở Trợ lý AI Quản lý Nhà trọ"
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: "var(--color-surface-2)",
              color: "var(--color-primary)",
            }}
          >
            <Sparkle size={14} weight="bold" />
          </div>
          <span>Trợ lý AI</span>
        </motion.button>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            style={{
              width: "min(420px, calc(100vw - 32px))",
              height: "min(620px, calc(100vh - 100px))",
              background: "var(--color-chat-window-bg)",
              backdropFilter: "blur(24px) saturate(180%)",
              WebkitBackdropFilter: "blur(24px) saturate(180%)",
              border: "1px solid var(--color-chat-window-border)",
              borderRadius: "var(--radius-xl, 18px)",
              boxShadow: "var(--shadow-glass)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 16px",
                borderBottom: "1px solid var(--color-border-soft)",
                background: "var(--color-chat-header-bg)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #D2C3F6 0%, #A384F5 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#151026",
                    boxShadow: "0 0 14px rgba(210, 195, 246, 0.5)",
                  }}
                >
                  <Robot size={20} weight="fill" />
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--color-fg)" }}>
                      Trợ lý AI Nhà trọ
                    </span>
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        background: "#10b981",
                        boxShadow: "0 0 6px #10b981",
                      }}
                    />
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--color-fg-3)" }}>
                    Hỏi đáp tự nhiên số liệu &amp; vận hành
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Làm mới cuộc trò chuyện"
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--color-fg-3)",
                    padding: 6,
                    borderRadius: "var(--radius-md, 8px)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <ArrowsCounterClockwise size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Thu nhỏ"
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--color-fg-3)",
                    padding: 6,
                    borderRadius: "var(--radius-md, 8px)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <CaretDown size={18} />
                </button>
              </div>
            </div>

            <AiMessageList
              messages={messages}
              isLoading={isLoading}
              copiedId={copiedId}
              onCopy={handleCopy}
              onSendSuggestion={(sug) => void handleSend(sug)}
              onDraftUpdated={handleDraftUpdated}
              messagesEndRef={messagesEndRef}
              variant="compact"
            />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "12px 14px",
                borderTop: "1px solid var(--color-border-soft)",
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
                placeholder="Hỏi về phòng, hợp đồng, hóa đơn, doanh thu..."
                disabled={isLoading}
                style={{
                  flex: 1,
                  background: "var(--color-input-bg)",
                  border: "1px solid var(--color-input-border)",
                  borderRadius: "var(--radius-md, 8px)",
                  padding: "9px 12px",
                  fontSize: "0.88rem",
                  color: "var(--color-fg)",
                  outline: "none",
                }}
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                style={{
                  background: !inputMessage.trim() || isLoading ? "var(--color-surface-3)" : "var(--color-primary)",
                  color: !inputMessage.trim() || isLoading ? "var(--color-fg-3)" : "var(--color-on-primary)",
                  border: "none",
                  borderRadius: "var(--radius-md, 8px)",
                  padding: "9px 14px",
                  cursor: !inputMessage.trim() || isLoading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: !inputMessage.trim() || isLoading ? "none" : "0 0 14px var(--color-primary-glow)",
                  transition: "all 0.18s ease",
                }}
                title="Gửi câu hỏi"
              >
                <PaperPlaneRight size={18} weight="fill" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
