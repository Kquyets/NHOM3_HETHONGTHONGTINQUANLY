"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { DownloadSimple, FloppyDisk, WarningCircle } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { RentalTaxReportDto } from "../../modules/finance/tax-report.service";

type PropertyOption = {
  id: string;
  name: string;
};

type Props = {
  properties: PropertyOption[];
};

export function TaxReportPanel({ properties }: Props) {
  const currentYear = new Date().getFullYear();
  const [taxYear, setTaxYear] = useState(currentYear);
  const [quarter, setQuarter] = useState<string>("all");
  const [propertyId, setPropertyId] = useState("all");
  const [report, setReport] = useState<RentalTaxReportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [thresholdInput, setThresholdInput] = useState(500_000_000);
  const [vatInput, setVatInput] = useState(5);
  const [pitInput, setPitInput] = useState(5);
  const [warnInput, setWarnInput] = useState(85);
  const [formCodeInput, setFormCodeInput] = useState("01/BĐS");

  const loadReport = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const qs = new URLSearchParams({ taxYear: String(taxYear) });
      if (quarter !== "all") qs.set("quarter", quarter);
      if (propertyId !== "all") qs.set("propertyId", propertyId);

      const data = await apiClient<RentalTaxReportDto>(`/api/finance/tax-report?${qs.toString()}`);
      setReport(data);
      setThresholdInput(data.config.annualThresholdVnd);
      setVatInput(data.config.vatRatePercent);
      setPitInput(data.config.pitRatePercent);
      setWarnInput(data.config.warningRatioPercent);
      setFormCodeInput(data.config.declarationFormCode);
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Không tải được báo cáo thuế.",
      });
    } finally {
      setLoading(false);
    }
  }, [propertyId, quarter, taxYear]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setMessage(null);
    try {
      await apiClient("/api/finance/tax-report", {
        method: "PUT",
        body: JSON.stringify({
          taxYear,
          annualThresholdVnd: Number(thresholdInput),
          vatRatePercent: Number(vatInput),
          pitRatePercent: Number(pitInput),
          warningRatioPercent: Number(warnInput),
          declarationFormCode: formCodeInput.trim() || "01/BĐS",
        }),
      });
      await loadReport();
      setMessage({ type: "ok", text: "Đã lưu cấu hình ngưỡng & thuế suất theo năm." });
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Không lưu được cấu hình.",
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const qs = new URLSearchParams({ taxYear: String(taxYear) });
      if (quarter !== "all") qs.set("quarter", quarter);
      if (propertyId !== "all") qs.set("propertyId", propertyId);

      const res = await fetch(`/api/finance/tax-report/export?${qs.toString()}`, {
        credentials: "include",
      });
      if (!res.ok) {
        setMessage({ type: "err", text: "Không thể xuất file CSV tờ khai 01/BĐS." });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `to-khai-01-BDS-${taxYear}${quarter !== "all" ? `-Q${quarter}` : ""}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setMessage({ type: "err", text: "Mất kết nối khi tải file CSV tờ khai." });
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        className="card"
        style={{
          padding: 16,
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <select aria-label="Chọn năm tính thuế" value={taxYear} onChange={(e) => setTaxYear(Number(e.target.value))} style={{ padding: "8px 10px" }}>
            {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>
          <select aria-label="Chọn quý kê khai" value={quarter} onChange={(e) => setQuarter(e.target.value)} style={{ padding: "8px 10px" }}>
            <option value="all">Cả năm {taxYear}</option>
            <option value="1">Quý 1/{taxYear}</option>
            <option value="2">Quý 2/{taxYear}</option>
            <option value="3">Quý 3/{taxYear}</option>
            <option value="4">Quý 4/{taxYear}</option>
          </select>
          <select aria-label="Lọc theo tòa nhà" value={propertyId} onChange={(e) => setPropertyId(e.target.value)} style={{ padding: "8px 10px" }}>
            <option value="all">Tất cả nhà trọ</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => void handleDownloadCsv()}
          disabled={!report}
          style={{ display: "flex", alignItems: "center", gap: 6 }}
        >
          <DownloadSimple size={15} weight="bold" />
          Xuất Excel tờ khai {formCodeInput}
        </button>
      </div>

      {message && (
        <div className={message.type === "err" ? "alert-error" : "card"} style={{ padding: "10px 14px", color: message.type === "ok" ? "#059669" : undefined }}>
          {message.text}
        </div>
      )}

      {loading || !report ? (
        <div className="card" style={{ padding: 24, color: "var(--color-fg-3)" }}>
          Đang tổng hợp số liệu từ hóa đơn đã thu...
        </div>
      ) : (
        <>
          {report.warningMessage && (
            <div
              className="card"
              style={{
                padding: "12px 16px",
                borderLeft: `4px solid ${report.exceedsThreshold ? "#dc2626" : "#f59e0b"}`,
                background: report.exceedsThreshold ? "rgba(239,68,68,0.08)" : "rgba(245,158,11,0.08)",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <WarningCircle size={20} style={{ color: report.exceedsThreshold ? "#dc2626" : "#d97706", flexShrink: 0 }} />
              <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>{report.warningMessage}</span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", fontWeight: 600 }}>DOANH THU THỰC THU NĂM</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: 4 }}>
                {report.annualCollectedRevenueVnd.toLocaleString("vi-VN")} đ
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--color-fg-3)", marginTop: 2 }}>
                Đạt {report.thresholdProgressPercent}% ngưỡng ({report.matchedPaymentCount} phiếu thu / {report.matchedInvoiceCount} hóa đơn)
              </div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", fontWeight: 600 }}>THUẾ GTGT ({report.config.vatRatePercent}%)</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: 4, color: "#2563eb" }}>
                {report.vatAmountVnd.toLocaleString("vi-VN")} đ
              </div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", fontWeight: 600 }}>THUẾ TNCN ({report.config.pitRatePercent}%)</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: 4, color: "#7c3aed" }}>
                {report.pitAmountVnd.toLocaleString("vi-VN")} đ
              </div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", fontWeight: 600 }}>TỔNG THUẾ KÊ KHAI ({report.config.declarationFormCode})</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: 4, color: report.totalTaxPayableVnd > 0 ? "#dc2626" : "#059669" }}>
                {report.totalTaxPayableVnd.toLocaleString("vi-VN")} đ
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveConfig} className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
              Tham số cấu hình tờ khai {formCodeInput} (lưu theo chủ nhà, không cố định trong mã nguồn)
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem" }}>
                Ngưỡng doanh thu/năm (VNĐ)
                <input type="number" min={0} step={1000000} value={thresholdInput} onChange={(e) => setThresholdInput(Number(e.target.value))} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem" }}>
                Thuế suất GTGT (%)
                <input type="number" min={0} max={100} step={0.5} value={vatInput} onChange={(e) => setVatInput(Number(e.target.value))} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem" }}>
                Thuế suất TNCN (%)
                <input type="number" min={0} max={100} step={0.5} value={pitInput} onChange={(e) => setPitInput(Number(e.target.value))} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem" }}>
                Ngưỡng cảnh báo sớm (%)
                <input type="number" min={1} max={100} value={warnInput} onChange={(e) => setWarnInput(Number(e.target.value))} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem" }}>
                Mã biểu mẫu tờ khai
                <input type="text" value={formCodeInput} onChange={(e) => setFormCodeInput(e.target.value)} />
              </label>
            </div>
            <div>
              <button type="submit" className="btn-secondary" disabled={savingConfig} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <FloppyDisk size={15} />
                {savingConfig ? "Đang lưu..." : "Lưu cấu hình & Tính lại"}
              </button>
            </div>
          </form>

          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", fontWeight: 700, borderBottom: "1px solid var(--color-border-soft)" }}>
              Phân bổ doanh thu theo Quý năm {report.taxYear}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Kỳ kê khai</th>
                    <th style={{ textAlign: "right" }}>Số phiếu thu</th>
                    <th style={{ textAlign: "right" }}>Doanh thu thực thu</th>
                    <th style={{ textAlign: "right" }}>Thuế GTGT</th>
                    <th style={{ textAlign: "right" }}>Thuế TNCN</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byQuarter.map((q) => (
                    <tr key={q.quarter}>
                      <td style={{ fontWeight: 600 }}>{q.label}</td>
                      <td style={{ textAlign: "right" }}>{q.paymentCount}</td>
                      <td style={{ textAlign: "right" }}>{q.collectedRevenueVnd.toLocaleString("vi-VN")} đ</td>
                      <td style={{ textAlign: "right" }}>{q.vatAmountVnd.toLocaleString("vi-VN")} đ</td>
                      <td style={{ textAlign: "right" }}>{q.pitAmountVnd.toLocaleString("vi-VN")} đ</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
