"use client";

import { useEffect, useState } from "react";
import { Code, Play } from "@phosphor-icons/react";
import { ApiKeyManager } from "../../components/integrations/api-key-manager";
import { AppHeader } from "../../components/layout/app-header";

type OpenApiSpec = {
  openapi: string;
  info: { title: string; version: string; description: string };
  paths: Record<
    string,
    Record<
      string,
      {
        summary?: string;
        description?: string;
        tags?: string[];
        parameters?: Array<{ name: string; in: string; required?: boolean; description?: string }>;
      }
    >
  >;
  components?: {
    schemas?: Record<string, unknown>;
  };
};

export default function ApiDocsPage() {
  const [spec, setSpec] = useState<OpenApiSpec | null>(null);
  const [mcpToken, setMcpToken] = useState("");
  const [mcpTool, setMcpTool] = useState("lookup_unpaid_invoices");
  const [mcpResult, setMcpResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    fetch("/api/openapi.json")
      .then((r) => r.json())
      .then((data) => setSpec(data as OpenApiSpec))
      .catch(() => null);
  }, []);

  const handleTestMcp = async () => {
    setTesting(true);
    setMcpResult(null);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${mcpToken.trim()}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: mcpTool, arguments: {} },
        }),
      });
      const json = await res.json();
      setMcpResult(JSON.stringify(json, null, 2));
    } catch (err) {
      setMcpResult(err instanceof Error ? err.message : "Lỗi kết nối MCP");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="main-container" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Code size={26} style={{ color: "var(--color-primary)" }} />
              OpenAPI &amp; Máy chủ MCP (Chỉ đọc)
            </h1>
            <p className="page-desc">
              Kết nối trợ lý AI bên ngoài (Claude, ChatGPT, Cursor) hoặc phần mềm kế toán bằng API Key phân quyền theo chủ nhà.
            </p>
          </div>
          <a href="/api/openapi.json" target="_blank" rel="noreferrer" className="btn-secondary">
            Tải OpenAPI 3.1 JSON
          </a>
        </div>

        <ApiKeyManager />

        {/* Interactive MCP Console */}
        <div className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontWeight: 700, fontSize: "1rem" }}>Kiểm thử trực tiếp MCP Server (`POST /api/mcp`)</div>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 10 }}>
            <input
              aria-label="Bearer API Key để kiểm thử MCP"
              value={mcpToken}
              onChange={(e) => setMcpToken(e.target.value)}
              placeholder="Dán Bearer API Key (hm_live_...)"
            />
            <select aria-label="Chọn công cụ MCP chỉ đọc" value={mcpTool} onChange={(e) => setMcpTool(e.target.value)}>
              <option value="lookup_unpaid_invoices">lookup_unpaid_invoices (invoices:read)</option>
              <option value="lookup_rooms">lookup_rooms (rooms:read)</option>
              <option value="lookup_contracts">lookup_contracts (contracts:read)</option>
              <option value="lookup_tenants">lookup_tenants (tenants:read)</option>
              <option value="lookup_maintenance">lookup_maintenance (maintenance:read)</option>
              <option value="get_overview_stats">get_overview_stats (stats:read)</option>
            </select>
            <button
              type="button"
              className="btn-primary"
              disabled={testing || !mcpToken.trim()}
              onClick={() => void handleTestMcp()}
              style={{ display: "flex", alignItems: "center", gap: 6 }}
            >
              <Play size={14} weight="fill" />
              {testing ? "Đang gọi..." : "Chạy MCP"}
            </button>
          </div>
          {mcpResult && (
            <pre
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 8,
                background: "var(--color-surface-subtle)",
                fontSize: "0.78rem",
                overflowX: "auto",
                maxHeight: 260,
              }}
            >
              {mcpResult}
            </pre>
          )}
        </div>

        {/* OpenAPI Spec Explorer */}
        <div className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontWeight: 700, fontSize: "1rem" }}>
            Danh sách Endpoints OpenAPI {spec?.openapi ?? "3.1.0"} (sinh tự động từ Zod Schemas)
          </div>
          {!spec ? (
            <p style={{ color: "var(--color-fg-3)" }}>Đang tải OpenAPI spec...</p>
          ) : (
            Object.entries(spec.paths).map(([path, methods]) =>
              Object.entries(methods).map(([method, op]) => (
                <div
                  key={`${method}-${path}`}
                  style={{
                    border: "1px solid var(--color-border-soft)",
                    borderRadius: 10,
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        fontSize: "0.74rem",
                        fontWeight: 800,
                        textTransform: "uppercase",
                        padding: "2px 8px",
                        borderRadius: 6,
                        background: method === "get" ? "#2563eb" : "#059669",
                        color: "#fff",
                      }}
                    >
                      {method}
                    </span>
                    <code style={{ fontWeight: 700, fontSize: "0.9rem" }}>{path}</code>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "var(--color-fg-2)" }}>
                    {op.summary}
                  </p>
                  {op.description && (
                    <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--color-fg-3)" }}>
                      {op.description}
                    </p>
                  )}
                </div>
              )),
            )
          )}
        </div>
      </main>
    </div>
  );
}
