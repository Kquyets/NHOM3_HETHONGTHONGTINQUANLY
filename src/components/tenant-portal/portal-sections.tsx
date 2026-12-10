"use client";

import {
  Camera,
  CheckCircle,
  Clock,
  Drop,
  Lightning,
  MagnifyingGlass,
  Plus,
  Printer,
  QrCode,
  Receipt,
  WarningCircle,
  Wrench,
} from "@phosphor-icons/react";
import { money } from "../../utils/format";
import type { InvoiceDetail, InvoiceStatus } from "../../modules/invoices/invoice.service";
import type {
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceRow,
  MaintenanceStatus,
} from "../../modules/maintenance/maintenance.service";
import type { TenantPortalData } from "../../modules/tenant-portal/tenant-portal.service";

export const formatBillingPeriod = (period: string) => {
  const parts = period.split("-");
  if (parts.length >= 2) return `Tháng ${parts[1]}/${parts[0]}`;
  return period;
};

const formatDateVN = (d: string | null) => {
  if (!d) return "—";
  const parts = d.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

const STATUS_CONFIG: Record<InvoiceStatus, { label: string; cls: string; Icon: typeof Clock }> = {
  draft:          { label: "Bản nháp",       cls: "badge neutral",     Icon: Clock },
  issued:         { label: "Chờ thanh toán", cls: "badge maintenance", Icon: WarningCircle },
  partially_paid: { label: "Trả một phần",   cls: "badge maintenance", Icon: Clock },
  paid:           { label: "Đã thanh toán",  cls: "badge ready",       Icon: CheckCircle },
  cancelled:      { label: "Đã hủy",         cls: "badge",             Icon: WarningCircle },
};

const MNT_STATUS_CONFIG: Record<MaintenanceStatus, { label: string; cls: string; Icon: typeof Clock }> = {
  pending:     { label: "Đang chờ tiếp nhận", cls: "badge neutral",     Icon: Clock },
  in_progress: { label: "Đang sửa chữa",      cls: "badge maintenance", Icon: Wrench },
  resolved:    { label: "Đã hoàn thành",      cls: "badge ready",       Icon: CheckCircle },
  cancelled:   { label: "Đã hủy",             cls: "badge",             Icon: WarningCircle },
};

const CATEGORY_LABELS: Record<MaintenanceCategory, string> = {
  plumbing: "Cấp thoát nước",
  electrical: "Điện sinh hoạt",
  appliance: "Thiết bị / Đồ dùng",
  internet: "Mạng / Internet",
  structural: "Cơ sở vật chất",
  other: "Khác",
};

const PRIORITY_LABELS: Record<MaintenancePriority, { label: string; color: string; bg: string }> = {
  low: { label: "Thấp", color: "#64748b", bg: "rgba(100,116,139,0.12)" },
  medium: { label: "Bình thường", color: "#2563eb", bg: "rgba(37,99,235,0.12)" },
  high: { label: "Cao", color: "#d97706", bg: "rgba(217,119,6,0.12)" },
  urgent: { label: "Khẩn cấp", color: "#dc2626", bg: "rgba(220,38,38,0.12)" },
};

interface PortalInvoicesSectionProps {
  totalInvoicesCount: number;
  filteredCount: number;
  paginatedInvoices: InvoiceDetail[];
  invSearch: string;
  onSearchChange: (val: string) => void;
  invStatusFilter: string;
  onStatusFilterChange: (val: string) => void;
  invPage: number;
  totalInvPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onOpenQr: (inv: InvoiceDetail) => void;
  onOpenPrint: (inv: InvoiceDetail) => void;
}

export function PortalInvoicesSection({
  totalInvoicesCount,
  filteredCount,
  paginatedInvoices,
  invSearch,
  onSearchChange,
  invStatusFilter,
  onStatusFilterChange,
  invPage,
  totalInvPages,
  pageSize,
  onPageChange,
  onOpenQr,
  onOpenPrint,
}: PortalInvoicesSectionProps) {
  return (
    <div id="invoices" style={{ marginBottom: "var(--space-3)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
            <Receipt size={20} style={{ color: "var(--color-primary)" }} /> Lịch sử Hóa đơn tiền phòng &amp; Dịch vụ
          </h2>
          <p className="text-muted" style={{ margin: "2px 0 0", fontSize: "var(--text-xs)" }}>
            Xem chi tiết các khoản thu, thanh toán qua mã VietQR và in phiếu thu A4.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ position: "relative", minWidth: 180 }}>
            <input
              type="text"
              className="input-field"
              style={{ paddingLeft: 28, height: 32, fontSize: "var(--text-xs)" }}
              placeholder="Tìm kỳ, số phòng..."
              value={invSearch}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            <MagnifyingGlass
              size={14}
              style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)" }}
            />
          </div>

          <select
            className="input-field"
            style={{ height: 32, fontSize: "var(--text-xs)", width: "auto" }}
            value={invStatusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="issued">Chờ thanh toán</option>
            <option value="partially_paid">Thanh toán một phần</option>
            <option value="paid">Đã thanh toán</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        </div>
      </div>

      {totalInvoicesCount === 0 ? (
        <div className="card" style={{ padding: "var(--space-4) var(--space-3)", textAlign: "center" }}>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(37,99,235,0.08)", color: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}>
            <Receipt size={22} />
          </div>
          <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 700, margin: "0 0 6px" }}>
            Chưa có hóa đơn nào được phát hành cho phòng này
          </h3>
          <p className="text-muted" style={{ margin: "0 auto", maxWidth: 480, fontSize: "var(--text-xs)", lineHeight: 1.6 }}>
            Chủ nhà hoặc Quản lý sẽ lập và gửi hóa đơn tiền phòng &amp; dịch vụ định kỳ hàng tháng (thường từ ngày 1 đến ngày 5). Sau khi phát hành, bạn có thể xem chi tiết từng khoản thu và quét mã VietQR để thanh toán trực tiếp tại đây.
          </p>
        </div>
      ) : filteredCount === 0 ? (
        <div className="card" style={{ padding: "var(--space-3)", textAlign: "center" }}>
          <p className="text-muted" style={{ margin: 0, fontSize: "var(--text-xs)" }}>
            Không tìm thấy hóa đơn nào khớp với từ khóa &quot;{invSearch}&quot; hoặc bộ lọc đã chọn.
          </p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Kỳ thu</th>
                  <th>Phòng</th>
                  <th>Hạn nộp</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginatedInvoices.map((inv) => {
                  const cfg = STATUS_CONFIG[inv.status];
                  return (
                    <tr key={inv.id}>
                      <td style={{ fontWeight: 600 }}>{formatBillingPeriod(inv.billingPeriodStart)}</td>
                      <td>Phòng {inv.roomNumber}</td>
                      <td className="text-muted">{formatDateVN(inv.dueDate ?? null)}</td>
                      <td style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{money.format(inv.totalAmount)}</td>
                      <td>
                        <span className={cfg.cls} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <cfg.Icon size={10} weight="fill" />
                          {cfg.label}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          {inv.status !== "paid" && inv.status !== "cancelled" && (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: "4px 8px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
                              onClick={() => onOpenQr(inv)}
                              title="Quét mã VietQR"
                            >
                              <QrCode size={13} /> VietQR
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-ghost"
                            style={{ padding: "4px 8px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
                            onClick={() => onOpenPrint(inv)}
                            title="In phiếu thu / Lưu PDF"
                          >
                            <Printer size={13} /> In / PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalInvPages > 1 && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 16px", borderTop: "1px solid var(--color-border)", fontSize: "var(--text-xs)" }}>
              <span className="text-muted">
                Hiển thị {(invPage - 1) * pageSize + 1} - {Math.min(invPage * pageSize, filteredCount)} trong số {filteredCount} hóa đơn
              </span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <button type="button" className="btn-ghost" style={{ padding: "4px 10px", fontSize: "var(--text-xs)" }} disabled={invPage <= 1} onClick={() => onPageChange(Math.max(1, invPage - 1))}>
                  Trước
                </button>
                <span style={{ fontWeight: 600 }}>Trang {invPage} / {totalInvPages}</span>
                <button type="button" className="btn-ghost" style={{ padding: "4px 10px", fontSize: "var(--text-xs)" }} disabled={invPage >= totalInvPages} onClick={() => onPageChange(Math.min(totalInvPages, invPage + 1))}>
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PortalMetersSection({
  meters,
  hasStay,
  onOpenPhotoOcr,
}: {
  meters: TenantPortalData["meters"];
  hasStay?: boolean;
  onOpenPhotoOcr?: () => void;
}) {
  return (
    <div id="utilities" style={{ marginBottom: "var(--space-3)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
            <Lightning size={20} style={{ color: "#eab308" }} /> Lịch sử Chỉ số Điện &amp; Nước
          </h2>
          <p className="text-muted" style={{ margin: "2px 0 0", fontSize: "var(--text-xs)" }}>
            Theo dõi số điện (kWh) và số nước (m³) theo từng kỳ chốt số kèm đơn giá và tiền ước tính.
          </p>
        </div>
        {hasStay && onOpenPhotoOcr && (
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 5 }}
            onClick={onOpenPhotoOcr}
          >
            <Camera size={14} /> Chụp ảnh gửi chỉ số
          </button>
        )}
      </div>

      {meters.length === 0 ? (
        <div className="card" style={{ padding: "var(--space-4) var(--space-3)", textAlign: "center" }}>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(234,179,8,0.08)", color: "#eab308", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}>
            <Lightning size={22} />
          </div>
          <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 700, margin: "0 0 6px" }}>Chưa có dữ liệu chốt số điện &amp; nước</h3>
          <p className="text-muted" style={{ margin: "0 auto", maxWidth: 480, fontSize: "var(--text-xs)", lineHeight: 1.6 }}>
            Ban quản lý sẽ chốt chỉ số công tơ điện nước định kỳ vào cuối mỗi tháng để tính số lượng tiêu thụ (kWh/m³). Dữ liệu đối chiếu kèm tiền ước tính sẽ hiển thị tại đây ngay khi có số liệu mới.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12 }}>
          {meters.map((m) => {
            const isElectric = m.utilityType === "electricity";
            const estimatedCost = m.consumption * (m.unitPriceSnapshot || 0);
            return (
              <div key={m.id} className="card" style={{ padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: "var(--text-sm)" }}>
                    {isElectric ? <Lightning size={16} weight="fill" style={{ color: "#eab308" }} /> : <Drop size={16} weight="fill" style={{ color: "#06b6d4" }} />}
                    <span>{isElectric ? "Điện sinh hoạt" : "Nước sinh hoạt"}</span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className="badge" style={{ fontSize: "10px" }}>Kỳ {m.billingPeriod}</span>
                    <div style={{ fontSize: "10px", color: "var(--color-fg-3)", marginTop: 2 }}>
                      Ngày chốt: {new Date(m.createdAt).toLocaleDateString("vi-VN")}
                    </div>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, textAlign: "center", background: "var(--color-surface)", padding: 8, borderRadius: 6, border: "1px solid var(--color-border)" }}>
                  <div>
                    <div className="text-muted" style={{ fontSize: "10px" }}>Số cũ</div>
                    <div style={{ fontWeight: 600, fontFamily: "var(--font-mono)" }}>{m.previousValue}</div>
                  </div>
                  <div>
                    <div className="text-muted" style={{ fontSize: "10px" }}>Số mới</div>
                    <div style={{ fontWeight: 600, fontFamily: "var(--font-mono)" }}>{m.currentValue}</div>
                  </div>
                  <div>
                    <div className="text-muted" style={{ fontSize: "10px" }}>Tiêu thụ</div>
                    <div style={{ fontWeight: 700, color: "var(--color-primary)", fontFamily: "var(--font-mono)" }}>
                      {m.consumption} {isElectric ? "kWh" : "m³"}
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", color: "var(--color-fg-3)", borderTop: "1px dashed var(--color-border)", paddingTop: 6 }}>
                  <span>Đơn giá: <strong>{m.unitPriceSnapshot ? `${money.format(m.unitPriceSnapshot)}/${isElectric ? "kWh" : "m³"}` : "Chưa cấu hình"}</strong></span>
                  <span>Ước tính: <strong style={{ color: m.unitPriceSnapshot ? "var(--color-primary)" : "var(--color-fg-3)" }}>{m.unitPriceSnapshot ? money.format(estimatedCost) : "Chưa có đơn giá"}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface PortalMaintenanceSectionProps {
  hasStay: boolean;
  requests: MaintenanceRow[];
  cancellingId: string | null;
  onOpenCreate: () => void;
  onCancel: (id: string) => void;
}

export function PortalMaintenanceSection({
  hasStay,
  requests,
  cancellingId,
  onOpenCreate,
  onCancel,
}: PortalMaintenanceSectionProps) {
  return (
    <div id="maintenance" style={{ marginBottom: "var(--space-3)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div>
          <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
            <Wrench size={20} style={{ color: "var(--color-primary)" }} /> Sự cố &amp; Yêu cầu sửa chữa
          </h2>
          <p className="text-muted" style={{ margin: "2px 0 0", fontSize: "var(--text-xs)" }}>
            Gửi thông báo hỏng hóc thiết bị, sự cố điện nước phòng trọ đến Ban quản lý.
          </p>
        </div>
        {hasStay && (
          <button type="button" className="btn-primary" style={{ fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }} onClick={onOpenCreate}>
            <Plus size={14} weight="bold" /> Tạo yêu cầu
          </button>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="card" style={{ padding: "var(--space-4) var(--space-3)", textAlign: "center" }}>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(37,99,235,0.08)", color: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}>
            <Wrench size={22} />
          </div>
          <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 700, margin: "0 0 6px" }}>Chưa có yêu cầu sửa chữa nào</h3>
          <p className="text-muted" style={{ margin: "0 auto", maxWidth: 480, fontSize: "var(--text-xs)", lineHeight: 1.6 }}>
            Nếu phòng trọ xảy ra sự cố kỹ thuật (điện, nước, bóng đèn hỏng, thiết bị hư hỏng...), bạn hãy nhấn nút <strong>&quot;Tạo yêu cầu&quot;</strong> bên trên để gửi thông báo đến Ban quản lý hỗ trợ xử lý kịp thời.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {requests.map((req) => {
            const cfg = MNT_STATUS_CONFIG[req.status] || MNT_STATUS_CONFIG.pending;
            return (
              <div key={req.id} className="card" style={{ padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 6 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 700, fontSize: "var(--text-sm)" }}>{req.title}</span>
                      <span className={cfg.cls} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "11px" }}>
                        <cfg.Icon size={12} weight="fill" /> {cfg.label}
                      </span>
                      {CATEGORY_LABELS[req.category] && (
                        <span className="badge" style={{ fontSize: "10px", background: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
                          {CATEGORY_LABELS[req.category]}
                        </span>
                      )}
                      {PRIORITY_LABELS[req.priority] && (
                        <span className="badge" style={{ fontSize: "10px", color: PRIORITY_LABELS[req.priority].color, backgroundColor: PRIORITY_LABELS[req.priority].bg, border: "none", fontWeight: 600 }}>
                          {PRIORITY_LABELS[req.priority].label}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
                      Phòng {req.roomNumber} • Tạo lúc {new Date(req.createdAt).toLocaleDateString("vi-VN")}
                    </div>
                  </div>
                  {req.status === "pending" && (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: "3px 8px", fontSize: "11px", color: "var(--color-danger, #ef4444)" }}
                      disabled={cancellingId === req.id}
                      onClick={() => onCancel(req.id)}
                      title="Hủy yêu cầu sửa chữa này"
                    >
                      {cancellingId === req.id ? "Đang hủy..." : "Hủy yêu cầu"}
                    </button>
                  )}
                </div>
                {req.description && <p style={{ margin: "6px 0", fontSize: "var(--text-xs)", color: "var(--color-fg)", lineHeight: 1.5 }}>{req.description}</p>}
                {req.photoUrl && (
                  <div style={{ marginTop: 6, marginBottom: 6 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={req.photoUrl} alt="Ảnh sự cố" style={{ maxWidth: 160, maxHeight: 110, objectFit: "cover", borderRadius: 6, border: "1px solid var(--color-border)" }} />
                  </div>
                )}
                {req.resolutionNotes && (
                  <div style={{ marginTop: 8, padding: "8px 10px", background: "rgba(16, 185, 129, 0.08)", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: 6, fontSize: "var(--text-xs)" }}>
                    <strong style={{ color: "#16a34a" }}>Phản hồi từ chủ nhà: </strong>
                    <span>{req.resolutionNotes}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
