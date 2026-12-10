"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  Buildings,
  CaretRight,
  CheckCircle,
  FileText,
  Lightning,
  Receipt,
  Users,
} from "@phosphor-icons/react";
import { money } from "../../utils/format";
import type { DashboardSummary } from "../../modules/dashboard/dashboard.service";

type DashboardAlertsProps = {
  unpaid: DashboardSummary["unpaidInvoices"];
  expiring: DashboardSummary["expiringContracts"];
};

export function DashboardAlerts({ unpaid, expiring }: DashboardAlertsProps) {
  return (
    <>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
          gap: 16,
          marginBottom: "var(--space-4)",
        }}
      >
        <motion.article
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <header className="card-header" style={{ padding: "16px 20px", borderBottom: "1px solid var(--color-border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="stat-icon" style={{ width: 28, height: 28, background: "var(--color-danger-bg)", color: "var(--color-danger)" }}>
                <Receipt size={16} weight="bold" />
              </div>
              <div>
                <h2 className="card-title" style={{ fontSize: "var(--text-base)" }}>Hóa đơn cần thu</h2>
                <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
                  {unpaid.length} hóa đơn đang chờ thanh toán
                </span>
              </div>
            </div>

            <Link href="/invoices" className="btn-secondary" style={{ padding: "5px 10px", fontSize: "var(--text-xs)", gap: 4 }}>
              <span>Tất cả</span>
              <CaretRight size={12} />
            </Link>
          </header>

          <div style={{ padding: unpaid.length === 0 ? "32px 20px" : "8px 0" }}>
            {unpaid.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--color-fg-3)" }}>
                <CheckCircle size={32} weight="fill" style={{ color: "var(--color-success)", margin: "0 auto 8px" }} />
                <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--color-fg-2)" }}>
                  Tuyệt vời! Không có hóa đơn nào nợ quá hạn.
                </p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="data-table" style={{ fontSize: "var(--text-xs)" }}>
                  <thead>
                    <tr>
                      <th>Phòng</th>
                      <th>Khách thuê</th>
                      <th>Còn nợ</th>
                      <th>Hạn trả</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unpaid.map((inv) => (
                      <tr key={inv.id}>
                        <td>
                          <span style={{ fontWeight: 600 }}>Phòng {inv.roomNumber}</span>
                          <div style={{ fontSize: "11px", color: "var(--color-fg-3)" }}>{inv.propertyName}</div>
                        </td>
                        <td>{inv.tenantName}</td>
                        <td style={{ color: "var(--color-danger)", fontWeight: 600, fontFamily: "var(--font-mono)" }}>
                          {money.format(inv.remainingAmount)}
                        </td>
                        <td>
                          {inv.isOverdue ? (
                            <span className="badge" style={{ background: "var(--color-danger-bg)", color: "var(--color-danger)" }}>
                              Quá {inv.daysOverdue} ngày
                            </span>
                          ) : inv.dueDate ? (
                            <span className="text-muted">{inv.dueDate}</span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.article>

        <motion.article
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <header className="card-header" style={{ padding: "16px 20px", borderBottom: "1px solid var(--color-border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="stat-icon" style={{ width: 28, height: 28, background: "var(--color-warning-bg)", color: "var(--color-warning)" }}>
                <FileText size={16} weight="bold" />
              </div>
              <div>
                <h2 className="card-title" style={{ fontSize: "var(--text-base)" }}>Hợp đồng sắp hết hạn</h2>
                <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
                  Trong vòng 30 ngày tới
                </span>
              </div>
            </div>

            <Link href="/contracts" className="btn-secondary" style={{ padding: "5px 10px", fontSize: "var(--text-xs)", gap: 4 }}>
              <span>Tất cả</span>
              <CaretRight size={12} />
            </Link>
          </header>

          <div style={{ padding: expiring.length === 0 ? "32px 20px" : "8px 0" }}>
            {expiring.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--color-fg-3)" }}>
                <CheckCircle size={32} weight="fill" style={{ color: "var(--color-success)", margin: "0 auto 8px" }} />
                <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--color-fg-2)" }}>
                  Không có hợp đồng nào hết hạn trong 30 ngày tới.
                </p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="data-table" style={{ fontSize: "var(--text-xs)" }}>
                  <thead>
                    <tr>
                      <th>Phòng</th>
                      <th>Khách thuê</th>
                      <th>Ngày hết hạn</th>
                      <th>Thời hạn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expiring.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <span style={{ fontWeight: 600 }}>Phòng {c.roomNumber}</span>
                          <div style={{ fontSize: "11px", color: "var(--color-fg-3)" }}>{c.propertyName}</div>
                        </td>
                        <td>{c.tenantName}</td>
                        <td className="text-muted">{c.endDate}</td>
                        <td>
                          <span
                            className="badge"
                            style={{
                              background: c.isUrgent ? "var(--color-danger-bg)" : "var(--color-warning-bg)",
                              color: c.isUrgent ? "var(--color-danger)" : "var(--color-warning)",
                              fontWeight: 600,
                            }}
                          >
                            {c.isUrgent ? `Gấp: còn ${c.daysRemaining} ngày` : `Còn ${c.daysRemaining} ngày`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.article>
      </div>

      <motion.div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
          padding: "16px 20px",
          background: "var(--color-surface)",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--color-border)",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35 }}
      >
        <span style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-3)", marginRight: 6 }}>
          Truy cập nhanh:
        </span>
        {[
          { href: "/properties", label: "Nhà & Phòng", Icon: Buildings },
          { href: "/tenants", label: "Khách thuê", Icon: Users },
          { href: "/contracts", label: "Hợp đồng", Icon: FileText },
          { href: "/meters", label: "Điện & Nước", Icon: Lightning },
          { href: "/invoices", label: "Hóa đơn", Icon: Receipt },
        ].map(({ href, label, Icon }) => (
          <motion.div key={label} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Link
              href={href}
              className="btn-secondary"
              style={{ fontSize: "var(--text-xs)", padding: "7px 14px", gap: 6 }}
            >
              <Icon size={14} />
              <span>{label}</span>
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </>
  );
}
