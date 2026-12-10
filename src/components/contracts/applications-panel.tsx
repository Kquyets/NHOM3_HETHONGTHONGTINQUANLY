"use client";

import { useState } from "react";
import {
  CheckCircle,
  FilePlus,
  QrCode,
  XCircle,
} from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { RentalApplicationDto } from "../../modules/applications/application.service";
import { formatPhoneNumber, money } from "../../utils/format";

interface ApplicationsPanelProps {
  applications: RentalApplicationDto[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onConvertedToContract: () => Promise<void>;
}

const APP_STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  pending: { label: "Chờ duyệt", cls: "badge maintenance" },
  approved: { label: "Đã duyệt — Sẵn sàng tạo HĐ", cls: "badge ready" },
  rejected: { label: "Đã từ chối", cls: "badge" },
  converted: { label: "Đã chuyển thành Hợp đồng", cls: "badge ready" },
};

export function ApplicationsPanel({
  applications,
  loading,
  onRefresh,
  onConvertedToContract,
}: ApplicationsPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleReview = async (id: string, status: "approved" | "rejected") => {
    try {
      setBusyId(id);
      setError(null);
      await apiClient(`/api/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Thao tác duyệt đơn thất bại.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConvert = async (id: string) => {
    try {
      setBusyId(id);
      setError(null);
      await apiClient(`/api/applications/${id}/convert-to-contract`, {
        method: "POST",
      });
      await onConvertedToContract();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chuyển thành hợp đồng thất bại.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="card" style={{ padding: "var(--space-3)" }}>
        <div className="skeleton" style={{ height: 48 }} />
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {error && <div className="alert-error" role="alert">{error}</div>}

      {applications.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon"><FilePlus size={28} /></div>
            <p className="text-muted" style={{ margin: 0 }}>
              Chưa có đơn đăng ký thuê phòng trực tuyến nào. Khách thuê có thể gửi đơn kèm quét QR CCCD tại trang Khám phá phòng.
            </p>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Phòng / Nhà trọ</th>
                  <th>Ứng viên &amp; CCCD (Đã che)</th>
                  <th>Thường trú &amp; Ngày vào</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => {
                  const badge = APP_STATUS_BADGE[app.status] || APP_STATUS_BADGE.pending;
                  return (
                    <tr key={app.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>Phòng {app.roomNumber}</div>
                        <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>{app.propertyName}</div>
                        {app.monthlyRent !== undefined && (
                          <div style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>{money.format(app.monthlyRent)}/tháng</div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                          <span>{app.fullName}</span>
                          {app.qrScanned && (
                            <span className="badge ready" style={{ fontSize: 10 }}>
                              <QrCode size={10} /> QR CCCD
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: "var(--color-fg-3)" }}>
                          SĐT: {formatPhoneNumber(app.phone)} • CCCD: {app.maskedNationalId || "Chưa có"}
                        </div>
                        {app.birthDate && (
                          <div style={{ fontSize: 11, color: "var(--color-fg-3)" }}>Ngày sinh: {app.birthDate}</div>
                        )}
                      </td>
                      <td style={{ fontSize: "var(--text-xs)" }}>
                        <div>{app.permanentAddress || "Chưa cập nhật địa chỉ"}</div>
                        <div className="text-muted">Dự kiến vào: {app.desiredMoveInDate} ({app.occupantsCount} người)</div>
                      </td>
                      <td>
                        <span className={badge.cls} style={{ fontSize: 11 }}>{badge.label}</span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                          {app.status === "pending" && (
                            <>
                              <button
                                type="button"
                                className="btn-primary"
                                style={{ padding: "4px 10px", fontSize: 11 }}
                                disabled={busyId === app.id}
                                onClick={() => void handleReview(app.id, "approved")}
                              >
                                <CheckCircle size={13} /> Duyệt đơn
                              </button>
                              <button
                                type="button"
                                className="btn-ghost"
                                style={{ padding: "4px 10px", fontSize: 11, color: "var(--color-danger)" }}
                                disabled={busyId === app.id}
                                onClick={() => void handleReview(app.id, "rejected")}
                              >
                                <XCircle size={13} /> Từ chối
                              </button>
                            </>
                          )}
                          {app.status === "approved" && (
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ padding: "5px 12px", fontSize: 11 }}
                              disabled={busyId === app.id}
                              onClick={() => void handleConvert(app.id)}
                            >
                              <FilePlus size={13} /> Tạo hợp đồng ngay (1 chạm)
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
