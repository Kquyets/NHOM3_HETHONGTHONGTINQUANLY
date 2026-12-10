"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowClockwise, WarningCircle } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { DashboardSummary } from "../../modules/dashboard/dashboard.service";
import { DashboardAlerts } from "./dashboard-alerts";
import { DashboardMetrics } from "./dashboard-metrics";

export function DashboardView() {
  const now = new Date();
  const [selectedProperty, setSelectedProperty] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (selectedProperty !== "all") {
        params.set("propertyId", selectedProperty);
      }
      params.set("month", selectedMonth.toString());
      params.set("year", selectedYear.toString());

      const res = await apiClient<DashboardSummary>(`/api/dashboard?${params.toString()}`);
      setSummary(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu bảng tổng quan.");
    } finally {
      setLoading(false);
    }
  }, [selectedProperty, selectedMonth, selectedYear]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const expiring = summary?.expiringContracts ?? [];
  const unpaid = summary?.unpaidInvoices ?? [];
  const properties = summary?.properties ?? [];

  return (
    <div className="main-container">
      <motion.div
        className="page-title-row"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <div>
          <h1 className="page-title">Tổng quan hệ thống</h1>
          <p className="page-desc">
            Theo dõi hiệu suất vận hành, doanh thu kỳ thu phí và các công việc cần xử lý ngay.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <div className="form-group-inline" style={{ margin: 0 }}>
            <select
              id="property-filter"
              value={selectedProperty}
              onChange={(e) => setSelectedProperty(e.target.value)}
              className="form-select"
              style={{ minWidth: 160, fontSize: "var(--text-xs)", padding: "7px 12px" }}
              aria-label="Chọn nhà trọ"
            >
              <option value="all">Tất cả nhà trọ ({properties.length} cơ sở)</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group-inline" style={{ margin: 0 }}>
            <select
              id="month-filter"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="form-select"
              style={{ fontSize: "var(--text-xs)", padding: "7px 10px" }}
              aria-label="Chọn tháng"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group-inline" style={{ margin: 0 }}>
            <select
              id="year-filter"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="form-select"
              style={{ fontSize: "var(--text-xs)", padding: "7px 10px" }}
              aria-label="Chọn năm"
            >
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>
          </div>

          <motion.button
            type="button"
            className="btn-secondary"
            onClick={fetchDashboard}
            disabled={loading}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            style={{ padding: "7px 12px", gap: 6, fontSize: "var(--text-xs)" }}
            aria-label="Làm mới dữ liệu"
          >
            <ArrowClockwise size={14} className={loading ? "animate-spin" : ""} />
            <span>Làm mới</span>
          </motion.button>
        </div>
      </motion.div>

      {error && (
        <motion.div
          className="alert-error"
          role="alert"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ marginBottom: "var(--space-3)" }}
        >
          <WarningCircle size={18} weight="bold" />
          <span>{error}</span>
        </motion.div>
      )}

      {loading && !summary ? (
        <div className="stats-grid" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-card" style={{ minHeight: 120 }}>
              <div
                className="skeleton"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "var(--radius-md)",
                  marginBottom: 12,
                }}
              />
              <div className="skeleton" style={{ width: "50%", height: 11, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: "40%", height: 28, marginBottom: 6 }} />
              <div className="skeleton" style={{ width: "70%", height: 11 }} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <DashboardMetrics
            summary={summary}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
          />
          <DashboardAlerts unpaid={unpaid} expiring={expiring} />
        </>
      )}
    </div>
  );
}
