"use client";

import { motion } from "motion/react";
import {
  ClockCountdown,
  CurrencyCircleDollar,
  Door,
  Lightning,
  WarningCircle,
} from "@phosphor-icons/react";
import { money } from "../../utils/format";
import type { DashboardSummary } from "../../modules/dashboard/dashboard.service";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.05, ease: "easeOut" as const },
  }),
};

type DashboardMetricsProps = {
  summary: DashboardSummary | null;
  selectedMonth: number;
  selectedYear: number;
};

export function DashboardMetrics({
  summary,
  selectedMonth,
  selectedYear,
}: DashboardMetricsProps) {
  const occupancy = summary?.occupancy ?? {
    totalRooms: 0,
    occupiedRooms: 0,
    vacantRooms: 0,
    maintenanceRooms: 0,
    occupancyRate: 0,
  };

  const financials = summary?.financials ?? {
    totalBilled: 0,
    totalCollected: 0,
    totalDebt: 0,
    unpaidInvoiceCount: 0,
    collectionRate: 100,
    totalExpenses: 0,
    totalDepositsHeld: 0,
    netProfit: 0,
  };

  const utilities = summary?.utilities ?? {
    electricityKwh: 0,
    waterM3: 0,
  };

  const expiring = summary?.expiringContracts ?? [];

  return (
    <>
      <section className="stats-grid" aria-label="Chỉ số hiệu suất chính">
        <motion.article
          className="stat-card"
          custom={0}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          whileHover={{ y: -3, transition: { duration: 0.2 } }}
        >
          <div className="stat-icon teal">
            <Door size={20} weight="fill" />
          </div>
          <span className="stat-label">Tỷ lệ lấp đầy</span>
          <div className="stat-value vacant">{occupancy.occupancyRate}%</div>
          <span className="stat-sub">
            {occupancy.occupiedRooms}/{occupancy.totalRooms} phòng đang có khách thuê
          </span>
        </motion.article>

        <motion.article
          className="stat-card"
          custom={1}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          whileHover={{ y: -3, transition: { duration: 0.2 } }}
        >
          <div className="stat-icon emerald">
            <CurrencyCircleDollar size={20} weight="fill" />
          </div>
          <span className="stat-label">
            Doanh thu T{selectedMonth}/{selectedYear}
          </span>
          <div className="stat-value" style={{ color: "var(--color-primary)" }}>
            {money.format(financials.totalBilled)}
          </div>
          <span className="stat-sub">
            Đã thu: {money.format(financials.totalCollected)} ({financials.collectionRate}%)
          </span>
        </motion.article>

        <motion.article
          className="stat-card"
          custom={2}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          whileHover={{ y: -3, transition: { duration: 0.2 } }}
        >
          <div
            className="stat-icon"
            style={{
              background: financials.totalDebt > 0 ? "var(--color-danger-bg)" : "var(--color-success-bg)",
              color: financials.totalDebt > 0 ? "var(--color-danger)" : "var(--color-success)",
            }}
          >
            <WarningCircle size={20} weight="fill" />
          </div>
          <span className="stat-label">Công nợ cần thu</span>
          <div
            className="stat-value"
            style={{
              color: financials.totalDebt > 0 ? "var(--color-danger)" : "var(--color-success)",
            }}
          >
            {money.format(financials.totalDebt)}
          </div>
          <span className="stat-sub">
            {financials.unpaidInvoiceCount === 0
              ? "Tất cả hóa đơn đã thanh toán xong"
              : `${financials.unpaidInvoiceCount} hóa đơn chưa thu đủ`}
          </span>
        </motion.article>

        <motion.article
          className="stat-card"
          custom={3}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          whileHover={{ y: -3, transition: { duration: 0.2 } }}
        >
          <div className="stat-icon amber">
            <ClockCountdown size={20} weight="fill" />
          </div>
          <span className="stat-label">Hợp đồng sắp hết hạn</span>
          <div
            className="stat-value"
            style={{
              color: expiring.length > 0 ? "var(--color-warning)" : "var(--color-fg)",
            }}
          >
            {expiring.length}
          </div>
          <span className="stat-sub">
            {expiring.filter((c) => c.isUrgent).length > 0
              ? `Có ${expiring.filter((c) => c.isUrgent).length} hợp đồng < 7 ngày tới`
              : "Trong vòng 30 ngày tiếp theo"}
          </span>
        </motion.article>

        <motion.article
          className="stat-card"
          custom={4}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          whileHover={{ y: -3, transition: { duration: 0.2 } }}
        >
          <div className="stat-icon" style={{ background: "rgba(168, 85, 247, 0.12)", color: "#c084fc" }}>
            <Lightning size={20} weight="fill" />
          </div>
          <span className="stat-label">Tiêu thụ điện / nước</span>
          <div className="stat-value" style={{ fontSize: "var(--text-xl)" }}>
            {utilities.electricityKwh} <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>kWh</span> / {utilities.waterM3} <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>m³</span>
          </div>
          <span className="stat-sub">Đã ghi chỉ số trong kỳ {selectedMonth}/{selectedYear}</span>
        </motion.article>
      </section>

      <motion.section
        className="card"
        style={{
          padding: "18px 20px",
          marginBottom: "var(--space-3)",
          background: "linear-gradient(135deg, var(--color-bg-subtle, rgba(255,255,255,0.03)) 0%, rgba(16, 185, 129, 0.05) 100%)",
          border: "1px solid var(--color-border-subtle, rgba(0,0,0,0.08))",
        }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981" }} />
            <span style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
              Dòng tiền thực tế &amp; Lợi nhuận thuần (T{selectedMonth}/{selectedYear})
            </span>
          </div>
          <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
            Doanh thu thực thu - Chi phí vận hành &amp; sửa chữa
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
          <div style={{ padding: "12px 14px", borderRadius: "var(--radius-md)", background: "rgba(16, 185, 129, 0.08)" }}>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>Tổng thu thực tế</div>
            <div style={{ fontSize: "var(--text-xl)", fontWeight: 700, color: "#10b981" }}>
              {money.format(financials.totalCollected)}
            </div>
            <div style={{ fontSize: "11px", color: "var(--color-fg-3)", marginTop: 2 }}>
              Tỷ lệ thu: {financials.collectionRate}%
            </div>
          </div>

          <div style={{ padding: "12px 14px", borderRadius: "var(--radius-md)", background: "rgba(239, 68, 68, 0.08)" }}>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>Tổng chi vận hành &amp; bảo trì</div>
            <div style={{ fontSize: "var(--text-xl)", fontWeight: 700, color: "#ef4444" }}>
              {money.format(financials.totalExpenses)}
            </div>
            <div style={{ fontSize: "11px", color: "var(--color-fg-3)", marginTop: 2 }}>
              Sự cố sửa chữa chủ trọ chịu
            </div>
          </div>

          <div style={{ padding: "12px 14px", borderRadius: "var(--radius-md)", background: "rgba(59, 130, 246, 0.08)" }}>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>Tổng tiền cọc đang giữ</div>
            <div style={{ fontSize: "var(--text-xl)", fontWeight: 700, color: "#3b82f6" }}>
              {money.format(financials.totalDepositsHeld)}
            </div>
            <div style={{ fontSize: "11px", color: "var(--color-fg-3)", marginTop: 2 }}>
              Hợp đồng đang có hiệu lực
            </div>
          </div>

          <div style={{ padding: "12px 14px", borderRadius: "var(--radius-md)", background: "rgba(168, 85, 247, 0.08)", border: "1px solid rgba(168, 85, 247, 0.2)" }}>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginBottom: 4 }}>Lợi nhuận thuần (Net Profit)</div>
            <div style={{ fontSize: "var(--text-xl)", fontWeight: 800, color: financials.netProfit >= 0 ? "#10b981" : "#ef4444" }}>
              {money.format(financials.netProfit)}
            </div>
            <div style={{ fontSize: "11px", color: "var(--color-fg-3)", marginTop: 2 }}>
              = Tổng thu - Chi phí sửa chữa
            </div>
          </div>
        </div>
      </motion.section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 16,
          marginBottom: "var(--space-3)",
        }}
      >
        <div className="card" style={{ padding: "18px 20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-fg)" }}>
              Phân bổ trạng thái phòng
            </span>
            <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
              Tổng: {occupancy.totalRooms} phòng
            </span>
          </div>

          <div
            style={{
              height: 10,
              width: "100%",
              background: "var(--color-surface-3)",
              borderRadius: "var(--radius-full)",
              overflow: "hidden",
              display: "flex",
              marginBottom: 14,
            }}
          >
            {occupancy.totalRooms > 0 && (
              <>
                <div
                  style={{
                    width: `${(occupancy.occupiedRooms / occupancy.totalRooms) * 100}%`,
                    background: "var(--color-success)",
                    transition: "width 0.4s ease",
                  }}
                  title={`Đang thuê: ${occupancy.occupiedRooms}`}
                />
                <div
                  style={{
                    width: `${(occupancy.vacantRooms / occupancy.totalRooms) * 100}%`,
                    background: "var(--color-primary)",
                    transition: "width 0.4s ease",
                  }}
                  title={`Phòng trống: ${occupancy.vacantRooms}`}
                />
                <div
                  style={{
                    width: `${(occupancy.maintenanceRooms / occupancy.totalRooms) * 100}%`,
                    background: "var(--color-warning)",
                    transition: "width 0.4s ease",
                  }}
                  title={`Bảo trì: ${occupancy.maintenanceRooms}`}
                />
              </>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--text-xs)", color: "var(--color-fg-2)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--color-success)" }} />
              Đang thuê: <strong>{occupancy.occupiedRooms}</strong>
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--color-primary)" }} />
              Trống: <strong>{occupancy.vacantRooms}</strong>
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--color-warning)" }} />
              Bảo trì: <strong>{occupancy.maintenanceRooms}</strong>
            </span>
          </div>
        </div>

        <div className="card" style={{ padding: "18px 20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-fg)" }}>
              Tiến độ thu tiền kỳ {selectedMonth}/{selectedYear}
            </span>
            <span style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-success)" }}>
              Đạt {financials.collectionRate}%
            </span>
          </div>

          <div
            style={{
              height: 10,
              width: "100%",
              background: "var(--color-surface-3)",
              borderRadius: "var(--radius-full)",
              overflow: "hidden",
              display: "flex",
              marginBottom: 14,
            }}
          >
            <div
              style={{
                width: `${Math.min(100, financials.collectionRate)}%`,
                background: "var(--color-success)",
                transition: "width 0.4s ease",
              }}
              title={`Đã thu: ${money.format(financials.totalCollected)}`}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--text-xs)", color: "var(--color-fg-2)" }}>
            <span>
              Đã thu: <strong style={{ color: "var(--color-success)" }}>{money.format(financials.totalCollected)}</strong>
            </span>
            <span>
              Chưa thu:{" "}
              <strong style={{ color: financials.totalDebt > 0 ? "var(--color-danger)" : "var(--color-fg-3)" }}>
                {money.format(Math.max(0, financials.totalBilled - financials.totalCollected))}
              </strong>
            </span>
          </div>
        </div>
      </section>

      {summary?.revenueTrend && summary.revenueTrend.length > 0 && (
        <motion.section
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          style={{ padding: "18px 20px", marginBottom: "var(--space-3)" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-fg)" }}>
                Xu hướng doanh thu &amp; thực thu 6 tháng gần nhất
              </div>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
                So sánh giữa tổng tiền phải thu và tiền thực tế đã thu theo từng kỳ
              </div>
            </div>
            <div style={{ display: "flex", gap: 14, fontSize: "var(--text-xs)" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: "var(--color-primary, #6366f1)" }} />
                Hóa đơn phát hành
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: "var(--color-success, #10b981)" }} />
                Thực tế đã thu
              </span>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${summary.revenueTrend.length}, 1fr)`,
              gap: 12,
              alignItems: "flex-end",
              minHeight: 140,
              paddingTop: 16,
            }}
          >
            {(() => {
              const maxVal = Math.max(
                1,
                ...summary.revenueTrend.map((t) => Math.max(t.billed, t.collected)),
              );
              return summary.revenueTrend.map((item, idx) => {
                const billedHeight = Math.max(6, Math.round((item.billed / maxVal) * 100));
                const collectedHeight = Math.max(6, Math.round((item.collected / maxVal) * 100));
                return (
                  <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 100, width: "100%", justifyContent: "center" }}>
                      <div
                        style={{
                          width: "35%",
                          maxWidth: 22,
                          height: `${billedHeight}%`,
                          background: "var(--color-primary, #6366f1)",
                          borderRadius: "3px 3px 0 0",
                          transition: "height 0.4s ease",
                        }}
                        title={`Phát hành: ${money.format(item.billed)}`}
                      />
                      <div
                        style={{
                          width: "35%",
                          maxWidth: 22,
                          height: `${collectedHeight}%`,
                          background: "var(--color-success, #10b981)",
                          borderRadius: "3px 3px 0 0",
                          transition: "height 0.4s ease",
                        }}
                        title={`Đã thu: ${money.format(item.collected)}`}
                      />
                    </div>
                    <span style={{ fontSize: "11px", fontWeight: 500, color: "var(--color-fg-2)" }}>
                      {item.label}
                    </span>
                    <span style={{ fontSize: "10px", color: "var(--color-fg-3)" }}>
                      {item.collected > 0 ? money.format(item.collected) : "0đ"}
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        </motion.section>
      )}
    </>
  );
}
