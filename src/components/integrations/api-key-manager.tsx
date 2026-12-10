"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, Key, Plus, Trash } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { ApiKeyScope, ApiKeySummaryDto, CreatedApiKeyDto } from "../../modules/integrations/api-key.service";

const SCOPE_LABELS: Record<ApiKeyScope, string> = {
  "invoices:read": "Hóa đơn & công nợ (invoices:read)",
  "rooms:read": "Phòng trọ (rooms:read)",
  "contracts:read": "Hợp đồng (contracts:read)",
  "tenants:read": "Khách thuê (tenants:read)",
  "maintenance:read": "Bảo trì & sự cố (maintenance:read)",
  "stats:read": "Tổng quan & thống kê (stats:read)",
};

export function ApiKeyManager() {
  const [keys, setKeys] = useState<ApiKeySummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("Claude Desktop MCP");
  const [selectedScopes, setSelectedScopes] = useState<ApiKeyScope[]>([
    "invoices:read",
    "rooms:read",
    "stats:read",
  ]);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadKeys = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient<{ keys: ApiKeySummaryDto[] }>("/api/integrations/api-keys");
      setKeys(res.keys ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadKeys();
  }, [loadKeys]);

  const toggleScope = (scope: ApiKeyScope) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNewlyCreatedKey(null);
    try {
      const created = await apiClient<CreatedApiKeyDto>("/api/integrations/api-keys", {
        method: "POST",
        body: JSON.stringify({ name, scopes: selectedScopes }),
      });
      setNewlyCreatedKey(created.plainTextKey);
      await loadKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo API key.");
    }
  };

  const handleRevoke = async (keyId: string) => {
    setError(null);
    try {
      await apiClient(`/api/integrations/api-keys/${keyId}`, { method: "DELETE" });
      await loadKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể thu hồi API key.");
    }
  };

  const handleCopy = () => {
    if (!newlyCreatedKey) return;
    navigator.clipboard.writeText(newlyCreatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <form onSubmit={handleCreate} className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: "1rem" }}>
          <Key size={18} style={{ color: "var(--color-primary)" }} />
          Tạo API Key mới (theo chủ nhà &amp; phạm vi quyền chỉ đọc)
        </div>

        <input
          aria-label="Tên kết nối API Key"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên kết nối (vd: Claude MCP, PowerBI, Kế toán)"
        />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 8 }}>
          {(Object.keys(SCOPE_LABELS) as ApiKeyScope[]).map((scope) => (
            <label
              key={scope}
              style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.84rem", cursor: "pointer" }}
            >
              <input
                type="checkbox"
                checked={selectedScopes.includes(scope)}
                onChange={() => toggleScope(scope)}
              />
              <span>{SCOPE_LABELS[scope]}</span>
            </label>
          ))}
        </div>

        {error && <div className="alert-error">{error}</div>}

        {newlyCreatedKey && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              background: "rgba(16,185,129,0.1)",
              border: "1px solid rgba(16,185,129,0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div style={{ fontSize: "0.84rem" }}>
              <strong>API Key mới (chỉ hiển thị 1 lần):</strong>{" "}
              <code style={{ userSelect: "all" }}>{newlyCreatedKey}</code>
            </div>
            <button type="button" className="btn-secondary" onClick={handleCopy} style={{ padding: "4px 10px", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: 4 }}>
              {copied ? <Check size={14} color="#059669" /> : <Copy size={14} />}
              {copied ? "Đã chép" : "Sao chép"}
            </button>
          </div>
        )}

        <div>
          <button type="submit" className="btn-primary" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Plus size={15} weight="bold" />
            Tạo API Key
          </button>
        </div>
      </form>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", fontWeight: 700, borderBottom: "1px solid var(--color-border-soft)" }}>
          Danh sách API Key của bạn
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tên khóa</th>
                <th>Prefix</th>
                <th>Phạm vi quyền</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: "right" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "var(--color-fg-3)" }}>
                    Đang tải...
                  </td>
                </tr>
              ) : keys.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "var(--color-fg-3)" }}>
                    Chưa có API Key nào.
                  </td>
                </tr>
              ) : (
                keys.map((k) => (
                  <tr key={k.id}>
                    <td style={{ fontWeight: 600 }}>{k.name}</td>
                    <td><code>{k.keyPrefix}</code></td>
                    <td style={{ fontSize: "0.78rem" }}>{k.scopes.join(", ")}</td>
                    <td>
                      <span style={{ color: k.revokedAt ? "#dc2626" : "#059669", fontWeight: 600, fontSize: "0.82rem" }}>
                        {k.revokedAt ? "Đã thu hồi" : "Hoạt động"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {!k.revokedAt && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => void handleRevoke(k.id)}
                          style={{ padding: "4px 10px", fontSize: "0.78rem", color: "#dc2626" }}
                        >
                          <Trash size={14} /> Thu hồi
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
