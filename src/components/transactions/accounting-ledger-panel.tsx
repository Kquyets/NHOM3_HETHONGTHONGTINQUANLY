"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowsClockwise, Bank, CheckCircle, DownloadSimple } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type {
  GeneralLedgerReportDto,
  TenantReceivablesReportDto,
} from "../../modules/finance/accounting.service";

type WebhookLogItem = {
  id: string;
  provider: string;
  transactionRef: string;
  transferAmount: number;
  transferContent: string;
  matchedInvoiceId: string | null;
  status: string;
  createdAt: string;
};

export function AccountingLedgerPanel() {
  const [ledger, setLedger] = useState<GeneralLedgerReportDto | null>(null);
  const [receivables, setReceivables] = useState<TenantReceivablesReportDto | null>(null);
  const [webhooks, setWebhooks] = useState<WebhookLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [txRef, setTxRef] = useState("");
  const [txAmount, setTxAmount] = useState(3500000);
  const [txContent, setTxContent] = useState("TT P101 202612");
  const [webhookMsg, setWebhookMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [l, r, w] = await Promise.all([
        apiClient<GeneralLedgerReportDto>("/api/finance/ledger"),
        apiClient<TenantReceivablesReportDto>("/api/finance/receivables"),
        apiClient<{ logs: WebhookLogItem[] }>("/api/webhooks/bank"),
      ]);
      setLedger(l);
      setReceivables(r);
      setWebhooks(w.logs ?? []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Không tải được dữ liệu kế toán.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSync = async () => {
    setSyncing(true);
    setErrorMsg(null);
    try {
      await apiClient("/api/finance/ledger", { method: "POST" });
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Đồng bộ sổ cái thất bại.");
    } finally {
      setSyncing(false);
    }
  };

  const handleReconcileTest = async (e: FormEvent) => {
    e.preventDefault();
    setWebhookMsg(null);
    setErrorMsg(null);
    try {
      const ref = txRef.trim() || `SIM-${Date.now()}`;
      const res = await apiClient<{ status: string; message: string }>("/api/webhooks/bank", {
        method: "POST",
        body: JSON.stringify({
          provider: "sepay",
          transactionRef: ref,
          transferAmount: Number(txAmount),
          transferContent: txContent,
        }),
      });
      setWebhookMsg(`[${res.status}] ${res.message}`);
      setTxRef("");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gửi đối soát webhook thất bại.");
    }
  };

  const handleDownloadCsv = async () => {
    setErrorMsg(null);
    try {
      const res = await fetch("/api/finance/ledger/export", { credentials: "include" });
      if (!res.ok) {
        setErrorMsg("Không thể xuất file CSV sổ cái kế toán.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "so-cai-ke-toan.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMsg("Mất kết nối khi tải file CSV sổ cái.");
    }
  };

  if (loading) {
    return (
      <div className="card" style={{ padding: 24, color: "var(--color-fg-3)" }}>
        Đang tải Sổ cái bút toán kép &amp; Công nợ khách thuê...
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {errorMsg && <div className="alert-error">{errorMsg}</div>}
      <div className="card" style={{ padding: 16, display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <CheckCircle size={20} weight="fill" style={{ color: ledger?.isBalanced ? "#059669" : "#dc2626" }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
              Cân đối Nợ / Có: {ledger?.isBalanced ? "CÂN BẰNG (Tổng Nợ = Tổng Có)" : "CHƯA CÂN BẰNG"}
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--color-fg-3)" }}>
              Tổng Nợ: {(ledger?.totalDebit ?? 0).toLocaleString("vi-VN")} đ | Tổng Có: {(ledger?.totalCredit ?? 0).toLocaleString("vi-VN")} đ | {ledger?.entryCount ?? 0} bút toán
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="btn-secondary" disabled={syncing} onClick={() => void handleSync()} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <ArrowsClockwise size={15} />
            {syncing ? "Đang đồng bộ..." : "Đồng bộ từ Phiếu thu/Cọc/Sửa chữa"}
          </button>
          <button type="button" className="btn-primary" onClick={() => void handleDownloadCsv()} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <DownloadSimple size={15} weight="bold" />
            Xuất Excel Sổ cái
          </button>
        </div>
      </div>

      {/* Tenant AR Summary */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", fontWeight: 700, borderBottom: "1px solid var(--color-border-soft)", display: "flex", justifyContent: "space-between" }}>
          <span>Công nợ phải thu theo khách thuê (khớp hóa đơn chưa thu)</span>
          <span style={{ color: "#dc2626" }}>
            Tổng phải thu: {(receivables?.totalReceivableVnd ?? 0).toLocaleString("vi-VN")} đ ({receivables?.unpaidInvoiceCount ?? 0} hóa đơn)
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Khách thuê</th>
                <th>Phòng</th>
                <th style={{ textAlign: "right" }}>Số HĐ chưa thu</th>
                <th style={{ textAlign: "right" }}>Còn phải thu (VNĐ)</th>
              </tr>
            </thead>
            <tbody>
              {(receivables?.tenants ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", color: "var(--color-fg-3)" }}>
                    Không có công nợ chưa thu.
                  </td>
                </tr>
              ) : (
                receivables?.tenants.map((t) => (
                  <tr key={t.tenantKey}>
                    <td style={{ fontWeight: 600 }}>{t.tenantName}</td>
                    <td>
                      {t.propertyName} — P.{t.roomNumber}
                    </td>
                    <td style={{ textAlign: "right" }}>{t.unpaidInvoiceCount}</td>
                    <td style={{ textAlign: "right", fontWeight: 700, color: "#dc2626" }}>
                      {t.totalReceivableVnd.toLocaleString("vi-VN")} đ
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bank Webhook Reconciliation */}
      <form onSubmit={handleReconcileTest} className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: "0.95rem" }}>
          <Bank size={18} style={{ color: "var(--color-primary)" }} />
          Đối soát tự động Webhook Ngân hàng (SePay / VietQR)
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
          <input aria-label="Mã giao dịch ngân hàng" placeholder="Mã GD (để trống tự sinh)" value={txRef} onChange={(e) => setTxRef(e.target.value)} />
          <input aria-label="Số tiền chuyển khoản" type="number" min={1000} value={txAmount} onChange={(e) => setTxAmount(Number(e.target.value))} placeholder="Số tiền (VNĐ)" />
          <input aria-label="Nội dung chuyển khoản" value={txContent} onChange={(e) => setTxContent(e.target.value)} placeholder="Nội dung CK (vd: TT P101 202612)" />
          <button type="submit" className="btn-secondary">Gửi webhook đối soát</button>
        </div>
        {webhookMsg && <div style={{ fontSize: "0.84rem", fontWeight: 600, color: "#2563eb" }}>{webhookMsg}</div>}
        {webhooks.length > 0 && (
          <div style={{ fontSize: "0.8rem", color: "var(--color-fg-3)" }}>
            Gần đây: {webhooks.slice(0, 3).map((w) => `${w.transactionRef} (${w.status})`).join(" • ")}
          </div>
        )}
      </form>

      {/* General Ledger Journal Entries */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", fontWeight: 700, borderBottom: "1px solid var(--color-border-soft)" }}>
          Bảng cân đối tài khoản (Trial Balance)
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Tên tài khoản</th>
                <th style={{ textAlign: "right" }}>Tổng Nợ</th>
                <th style={{ textAlign: "right" }}>Tổng Có</th>
                <th style={{ textAlign: "right" }}>Chênh lệch</th>
              </tr>
            </thead>
            <tbody>
              {(ledger?.trialBalance ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "var(--color-fg-3)" }}>
                    Chưa có bút toán nào. Nhấn &quot;Đồng bộ từ Phiếu thu/Cọc/Sửa chữa&quot; để hạch toán tự động.
                  </td>
                </tr>
              ) : (
                ledger?.trialBalance.map((acc) => (
                  <tr key={acc.accountCode}>
                    <td style={{ fontWeight: 700 }}>{acc.accountCode}</td>
                    <td>{acc.accountName}</td>
                    <td style={{ textAlign: "right" }}>{acc.totalDebit.toLocaleString("vi-VN")} đ</td>
                    <td style={{ textAlign: "right" }}>{acc.totalCredit.toLocaleString("vi-VN")} đ</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{acc.netBalance.toLocaleString("vi-VN")} đ</td>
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
