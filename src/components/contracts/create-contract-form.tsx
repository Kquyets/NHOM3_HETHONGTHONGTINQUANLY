"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Buildings, CalendarBlank, Door, WarningCircle } from "@phosphor-icons/react";
import { apiClient } from "../../lib/api-client";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";
import type { TenantRow } from "../../modules/tenants/tenant.service";
import { formatNumberWithDots, formatPhoneNumber, money } from "../../utils/format";
import { validateDateRange, validatePositiveNumber } from "../../utils/form-validation";

export type CreateContractPayload = {
  roomId: string;
  startDate: string;
  endDate: string;
  monthlyRentSnapshot: string;
  depositSnapshot: string;
  paymentCycleMonths: number;
  handoverInventory: string;
  tenantIds: string[];
};

export function CreateContractForm({
  submitting,
  properties,
  allTenants,
  onSubmit,
  onCancel,
}: {
  submitting: boolean;
  properties: PropertyRow[];
  allTenants: TenantRow[];
  onSubmit: (data: CreateContractPayload) => void;
  onCancel: () => void;
}) {
  const [selectedPropertyId, setSelectedPropertyId] = useState(properties[0]?.id || "");
  const [propertyRooms, setPropertyRooms] = useState<RoomRow[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [deposit, setDeposit] = useState("");
  const [paymentCycleMonths, setPaymentCycleMonths] = useState<number>(1);
  const [handoverInventory, setHandoverInventory] = useState("");
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);
  const [tenantSearch, setTenantSearch] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedPropertyId) return;
    const fetchRooms = async () => {
      try {
        setLoadingRooms(true);
        const res = await apiClient<{ rooms: RoomRow[] }>(`/api/properties/${selectedPropertyId}/rooms`);
        setPropertyRooms(res.rooms);
        if (res.rooms.length > 0) {
          setRoomId(res.rooms[0].id);
          setMonthlyRent(formatNumberWithDots(res.rooms[0].monthlyRent || ""));
          setDeposit(formatNumberWithDots(res.rooms[0].monthlyRent || ""));
        } else {
          setRoomId("");
        }
      } catch {
        setPropertyRooms([]);
      } finally {
        setLoadingRooms(false);
      }
    };
    void fetchRooms();
  }, [selectedPropertyId]);

  const handleRoomChange = (rId: string) => {
    setRoomId(rId);
    const found = propertyRooms.find((r) => r.id === rId);
    if (found) {
      setMonthlyRent(formatNumberWithDots(found.monthlyRent));
      if (!deposit) setDeposit(formatNumberWithDots(found.monthlyRent));
    }
  };

  const handleToggleTenant = (tId: string) => {
    setSelectedTenantIds((prev) =>
      prev.includes(tId) ? prev.filter((id) => id !== tId) : [...prev, tId],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const dateErr = validateDateRange(startDate, endDate);
    if (dateErr) {
      setFormError(dateErr);
      return;
    }
    const rentErr = validatePositiveNumber(monthlyRent, "Tiền thuê");
    if (rentErr) {
      setFormError(rentErr);
      return;
    }
    const depositErr = validatePositiveNumber(deposit, "Tiền cọc");
    if (depositErr) {
      setFormError(depositErr);
      return;
    }
    setFormError(null);
    onSubmit({
      roomId,
      startDate,
      endDate,
      monthlyRentSnapshot: monthlyRent.replace(/[^0-9]/g, "") || monthlyRent,
      depositSnapshot: deposit.replace(/[^0-9]/g, "") || deposit,
      paymentCycleMonths,
      handoverInventory,
      tenantIds: selectedTenantIds,
    });
  };

  const filteredTenants = allTenants.filter(
    (t) =>
      t.fullName.toLowerCase().includes(tenantSearch.toLowerCase()) ||
      (t.phone && t.phone.includes(tenantSearch)),
  );

  return (
    <form onSubmit={handleSubmit} style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="c-prop">Nhà trọ / Tòa nhà *</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <Buildings size={15} />
            </span>
            <select id="c-prop" className="form-control" style={{ paddingLeft: 34 }} value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)} required>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="c-room">Phòng thuê *</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <Door size={15} />
            </span>
            <select id="c-room" className="form-control" style={{ paddingLeft: 34 }} value={roomId} onChange={(e) => handleRoomChange(e.target.value)} disabled={loadingRooms || propertyRooms.length === 0} required>
              {propertyRooms.length === 0 ? (
                <option value="">(Không có phòng nào trong nhà trọ này)</option>
              ) : (
                propertyRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Phòng {r.roomNumber} — {money.format(r.monthlyRent)}/tháng ({r.status === "ready" ? "Sẵn sàng" : "Bảo trì"})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="c-start">Ngày bắt đầu *</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <CalendarBlank size={15} />
            </span>
            <input id="c-start" type="date" className="form-control" style={{ paddingLeft: 34 }} value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="c-end">Ngày kết thúc (tùy chọn)</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <CalendarBlank size={15} />
            </span>
            <input id="c-end" type="date" className="form-control" style={{ paddingLeft: 34 }} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="c-rent">Tiền thuê / tháng (VND) *</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", fontWeight: 700, fontSize: 13, pointerEvents: "none" }}>đ</span>
            <input id="c-rent" type="text" inputMode="numeric" className="form-control" style={{ paddingLeft: 30 }} placeholder="VD: 3.000.000đ" value={monthlyRent} onChange={(e) => setMonthlyRent(formatNumberWithDots(e.target.value))} required />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="c-deposit">Tiền đặt cọc (VND) *</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", fontWeight: 700, fontSize: 13, pointerEvents: "none" }}>đ</span>
            <input id="c-deposit" type="text" inputMode="numeric" className="form-control" style={{ paddingLeft: 30 }} placeholder="VD: 3.000.000đ" value={deposit} onChange={(e) => setDeposit(formatNumberWithDots(e.target.value))} required />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="c-cycle">Chu kỳ thanh toán *</label>
          <select id="c-cycle" className="form-control" value={paymentCycleMonths} onChange={(e) => setPaymentCycleMonths(Number(e.target.value))}>
            <option value={1}>1 tháng / lần (Mặc định)</option>
            <option value={2}>2 tháng / lần</option>
            <option value={3}>3 tháng / lần (Theo quý)</option>
            <option value={6}>6 tháng / lần (Nửa năm)</option>
            <option value={12}>12 tháng / lần (Theo năm)</option>
          </select>
        </div>
      </div>

      <div className="form-group" style={{ marginBottom: 0 }}>
        <label htmlFor="c-inventory">Biên bản bàn giao tài sản &amp; đồ đạc đính kèm hợp đồng</label>
        <textarea id="c-inventory" className="form-control" rows={2} placeholder="VD: Bàn giao 01 điều hòa Daikin kèm remote, 01 bình nóng lạnh Rossi, 01 giường gỗ 1m6..." value={handoverInventory} onChange={(e) => setHandoverInventory(e.target.value)} />
      </div>

      <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <label style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg)", margin: 0, textTransform: "uppercase" }}>
            Khách thuê phòng ({selectedTenantIds.length} người được chọn)
          </label>
          <input type="search" placeholder="Tìm theo tên hoặc SĐT..." value={tenantSearch} onChange={(e) => setTenantSearch(e.target.value)} className="form-control" style={{ width: 220, height: 32, fontSize: 12 }} />
        </div>

        {allTenants.length === 0 ? (
          <div style={{ fontSize: 12, color: "var(--color-fg-3)", padding: "10px 0" }}>
            Chưa có hồ sơ khách thuê nào trong danh bạ. Bạn vẫn có thể tạo hợp đồng trước và gán khách sau.
          </div>
        ) : (
          <div style={{ maxHeight: 160, overflowY: "auto", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", padding: 8, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 8 }}>
            {filteredTenants.map((t) => {
              const isSelected = selectedTenantIds.includes(t.id);
              return (
                <div
                  key={t.id}
                  onClick={() => handleToggleTenant(t.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "6px 10px",
                    borderRadius: "var(--radius-md)",
                    background: isSelected ? "var(--color-primary-light)" : "var(--color-surface-2)",
                    border: isSelected ? "1px solid var(--color-primary)" : "1px solid var(--color-border)",
                    cursor: "pointer",
                    fontSize: 12.5,
                  }}
                >
                  <input type="checkbox" checked={isSelected} onChange={() => {}} style={{ pointerEvents: "none" }} />
                  <div style={{ overflow: "hidden" }}>
                    <div style={{ fontWeight: 600, whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{t.fullName}</div>
                    <div style={{ fontSize: 11, color: "var(--color-fg-3)" }}>{t.phone ? formatPhoneNumber(t.phone) : "Chưa có SĐT"}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {formError && (
        <div style={{ color: "var(--color-danger, #ef4444)", fontSize: 13, background: "rgba(239, 68, 68, 0.1)", padding: "8px 12px", borderRadius: 6, display: "flex", alignItems: "center", gap: 6 }}>
          <WarningCircle size={15} />
          {formError}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
        <button type="button" className="btn-ghost" onClick={onCancel}>Hủy</button>
        <motion.button type="submit" className="btn-primary" disabled={submitting || !roomId || !startDate} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          {submitting ? "Đang lưu..." : "Lập hợp đồng"}
        </motion.button>
      </div>
    </form>
  );
}
