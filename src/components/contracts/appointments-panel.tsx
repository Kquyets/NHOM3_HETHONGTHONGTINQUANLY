"use client";

import { useState } from "react";
import { CalendarCheck, CheckCircle, Phone, XCircle } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type {
  AppointmentStatus,
  ViewingAppointmentRow,
} from "../../modules/explore/viewing-appointments.service";
import { formatPhoneNumber } from "../../utils/format";

interface AppointmentsPanelProps {
  appointments: ViewingAppointmentRow[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const APPT_BADGE: Record<AppointmentStatus, { label: string; cls: string }> = {
  pending: { label: "Chờ xác nhận", cls: "badge maintenance" },
  confirmed: { label: "Đã xác nhận", cls: "badge ready" },
  cancelled: { label: "Đã hủy", cls: "badge" },
};

export function AppointmentsPanel({
  appointments,
  loading,
  onRefresh,
}: AppointmentsPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      setBusyId(id);
      setError(null);
      await apiClient(`/api/appointments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cập nhật lịch hẹn thất bại.");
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

      {appointments.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon"><CalendarCheck size={28} /></div>
            <p className="text-muted" style={{ margin: 0 }}>
              Chưa có lịch hẹn xem phòng nào từ khách tìm phòng.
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
                  <th>Khách hẹn xem</th>
                  <th>Thời gian mong muốn</th>
                  <th>Ghi chú</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => {
                  const badge = APPT_BADGE[appt.status] || APPT_BADGE.pending;
                  return (
                    <tr key={appt.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>Phòng {appt.roomNumber}</div>
                        <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
                          {appt.propertyName}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{appt.applicantName}</div>
                        <div style={{ fontSize: 11.5, color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 4 }}>
                          <Phone size={11} /> {formatPhoneNumber(appt.applicantPhone)}
                        </div>
                        {appt.applicantEmail && (
                          <div style={{ fontSize: 11, color: "var(--color-fg-3)" }}>{appt.applicantEmail}</div>
                        )}
                      </td>
                      <td style={{ fontSize: "var(--text-xs)", fontWeight: 600 }}>
                        {new Date(appt.preferredDate).toLocaleString("vi-VN")}
                      </td>
                      <td style={{ fontSize: "var(--text-xs)", maxWidth: 220 }}>
                        {appt.notes || <span className="text-muted">—</span>}
                      </td>
                      <td>
                        <span className={badge.cls} style={{ fontSize: 11 }}>{badge.label}</span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {appt.status === "pending" ? (
                          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ padding: "4px 10px", fontSize: 11 }}
                              disabled={busyId === appt.id}
                              onClick={() => void handleStatusChange(appt.id, "confirmed")}
                            >
                              <CheckCircle size={13} /> Xác nhận
                            </button>
                            <button
                              type="button"
                              className="btn-ghost"
                              style={{ padding: "4px 10px", fontSize: 11, color: "var(--color-danger)" }}
                              disabled={busyId === appt.id}
                              onClick={() => void handleStatusChange(appt.id, "cancelled")}
                            >
                              <XCircle size={13} /> Hủy
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted" style={{ fontSize: 11 }}>Đã xử lý</span>
                        )}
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
