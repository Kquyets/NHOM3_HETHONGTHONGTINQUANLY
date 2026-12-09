"use client";

import { FluentDatePicker } from "../ui/fluent-date-picker";
import { money } from "../../utils/format";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";

export type MatrixEntry = {
  prevElec: number;
  currElec: number;
  waterOccupants: number;
  wifiCount: number;
  vehicleCount: number;
};

type MeterMatrixTabProps = {
  properties: PropertyRow[];
  selectedPropertyId: string;
  billingMonth: string;
  propertyRooms: RoomRow[];
  loadingRooms: boolean;
  matrixData: Record<string, MatrixEntry>;
  activeElecRate: number;
  activeWaterRate: number;
  fixedWifiRate: number;
  fixedVehicleRate: number;
  onPropertyChange: (id: string) => void;
  onBillingMonthChange: (val: string) => void;
  onUpdateField: (roomId: string, field: keyof MatrixEntry, val: number) => void;
};

export function MeterMatrixTab({
  properties,
  selectedPropertyId,
  billingMonth,
  propertyRooms,
  loadingRooms,
  matrixData,
  activeElecRate,
  activeWaterRate,
  fixedWifiRate,
  fixedVehicleRate,
  onPropertyChange,
  onBillingMonthChange,
  onUpdateField,
}: MeterMatrixTabProps) {
  const totalElecKWh = propertyRooms.reduce((sum, r) => {
    const entry = matrixData[r.id];
    return entry ? sum + Math.max(0, entry.currElec - entry.prevElec) : sum;
  }, 0);
  const totalElecCost = totalElecKWh * activeElecRate;
  const totalWaterOccupants = propertyRooms.reduce(
    (sum, r) => sum + (matrixData[r.id]?.waterOccupants || 0),
    0,
  );
  const totalWaterCost = totalWaterOccupants * activeWaterRate;
  const totalWifiCost =
    propertyRooms.reduce((sum, r) => sum + (matrixData[r.id]?.wifiCount || 0), 0) * fixedWifiRate;
  const totalVehicleCount = propertyRooms.reduce(
    (sum, r) => sum + (matrixData[r.id]?.vehicleCount || 0),
    0,
  );
  const totalVehicleCost = totalVehicleCount * fixedVehicleRate;
  const grandTotalServices = totalElecCost + totalWaterCost + totalWifiCost + totalVehicleCost;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px var(--space-3)",
          backgroundColor: "var(--color-bg)",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--color-border)",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label htmlFor="m-prop" style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-3)", margin: 0 }}>
              Nhà trọ:
            </label>
            <select
              id="m-prop"
              className="form-control"
              style={{ minWidth: 180, height: 34, fontSize: "var(--text-xs)" }}
              value={selectedPropertyId}
              onChange={(e) => onPropertyChange(e.target.value)}
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label htmlFor="m-month" style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-3)", margin: 0 }}>
              Tháng:
            </label>
            <FluentDatePicker
              id="m-month"
              mode="month"
              value={billingMonth}
              onChange={onBillingMonthChange}
            />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: "11.5px", color: "var(--color-fg-3)", flexWrap: "wrap" }}>
          <span style={{ fontWeight: 600, color: "var(--color-fg-2)" }}>Đơn giá:</span>
          <span>Điện: <strong style={{ color: "var(--color-fg)" }}>{money.format(activeElecRate)}/kWh</strong></span>
          <span style={{ color: "var(--color-border)" }}>•</span>
          <span>Nước: <strong style={{ color: "var(--color-fg)" }}>{money.format(activeWaterRate)}/người</strong></span>
          <span style={{ color: "var(--color-border)" }}>•</span>
          <span>Wifi: <strong style={{ color: "var(--color-fg)" }}>{money.format(fixedWifiRate)}/tháng</strong></span>
          <span style={{ color: "var(--color-border)" }}>•</span>
          <span>Gửi xe: <strong style={{ color: "var(--color-fg)" }}>{money.format(fixedVehicleRate)}/xe</strong></span>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="table-responsive" style={{ overflowX: "auto" }}>
          <table className="matrix-table" style={{ width: "100%", textAlign: "left" }}>
            <thead>
              <tr>
                <th rowSpan={2} style={{ minWidth: 90, verticalAlign: "middle" }}>
                  Phòng
                </th>
                <th colSpan={4} style={{ textAlign: "center", borderLeft: "1px solid var(--color-border)", borderRight: "1px solid var(--color-border)" }} className="matrix-th-group">
                  Điện ({money.format(activeElecRate)}/kWh)
                </th>
                <th colSpan={2} style={{ textAlign: "center", borderRight: "1px solid var(--color-border)" }} className="matrix-th-group">
                  Nước ({money.format(activeWaterRate)}/người)
                </th>
                <th rowSpan={2} style={{ textAlign: "right", borderRight: "1px solid var(--color-border)", minWidth: 75, verticalAlign: "middle" }}>
                  <div>Wifi</div>
                  <div style={{ fontSize: 10, fontWeight: 400, color: "var(--color-fg-3)" }}>{money.format(fixedWifiRate)}</div>
                </th>
                <th colSpan={2} style={{ textAlign: "center", borderRight: "1px solid var(--color-border)" }} className="matrix-th-group">
                  Gửi xe ({money.format(fixedVehicleRate)}/xe)
                </th>
                <th rowSpan={2} style={{ textAlign: "right", minWidth: 95, verticalAlign: "middle" }}>
                  Tổng dịch vụ
                </th>
              </tr>
              <tr className="matrix-th-sub">
                <th style={{ borderLeft: "1px solid var(--color-border)", width: 60, textAlign: "right" }}>Số cũ</th>
                <th style={{ width: 68, textAlign: "right" }}>Số mới</th>
                <th style={{ width: 48, textAlign: "right" }}>Dùng</th>
                <th style={{ borderRight: "1px solid var(--color-border)", width: 80, textAlign: "right" }}>Tiền điện</th>
                <th style={{ width: 50, textAlign: "right" }}>Số người</th>
                <th style={{ borderRight: "1px solid var(--color-border)", width: 80, textAlign: "right" }}>Tiền nước</th>
                <th style={{ width: 48, textAlign: "right" }}>Số xe</th>
                <th style={{ borderRight: "1px solid var(--color-border)", width: 80, textAlign: "right" }}>Tiền xe</th>
              </tr>
            </thead>
            <tbody>
              <tr className="matrix-summary-row">
                <td style={{ fontWeight: 700, color: "var(--color-fg)" }}>Tổng cộng:</td>
                <td style={{ borderLeft: "1px solid var(--color-border)", textAlign: "center", color: "var(--color-fg-3)" }}>—</td>
                <td style={{ textAlign: "center", color: "var(--color-fg-3)" }}>—</td>
                <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{totalElecKWh.toFixed(0)} kWh</td>
                <td style={{ borderRight: "1px solid var(--color-border)", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{money.format(totalElecCost)}</td>
                <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{totalWaterOccupants} ng</td>
                <td style={{ borderRight: "1px solid var(--color-border)", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{money.format(totalWaterCost)}</td>
                <td style={{ borderRight: "1px solid var(--color-border)", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{money.format(totalWifiCost)}</td>
                <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{totalVehicleCount} xe</td>
                <td style={{ borderRight: "1px solid var(--color-border)", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{money.format(totalVehicleCost)}</td>
                <td style={{ textAlign: "right", fontWeight: 700, color: "var(--color-primary)", fontVariantNumeric: "tabular-nums" }}>{money.format(grandTotalServices)}</td>
              </tr>

              {loadingRooms ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: "center", padding: 32 }}>
                    <span className="spinner" role="status" aria-label="Đang tải" /> Đang tải danh sách phòng...
                  </td>
                </tr>
              ) : propertyRooms.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: "center", padding: 32, color: "var(--color-fg-3)" }}>
                    Nhà trọ này chưa có phòng nào. Hãy thêm phòng tại mục Nhà trọ &amp; Phòng.
                  </td>
                </tr>
              ) : (
                propertyRooms.map((room) => {
                  const entry = matrixData[room.id] || {
                    prevElec: 0,
                    currElec: 0,
                    waterOccupants: 1,
                    wifiCount: 1,
                    vehicleCount: 1,
                  };
                  const elecUsage = Math.max(0, entry.currElec - entry.prevElec);
                  const elecCost = elecUsage * activeElecRate;
                  const waterCost = entry.waterOccupants * activeWaterRate;
                  const wifiCost = entry.wifiCount * fixedWifiRate;
                  const vehicleCost = entry.vehicleCount * fixedVehicleRate;
                  const roomTotal = elecCost + waterCost + wifiCost + vehicleCost;

                  return (
                    <tr key={room.id}>
                      <td style={{ fontWeight: 600 }}>Phòng {room.roomNumber}</td>
                      <td style={{ borderLeft: "1px solid var(--color-border)" }}>
                        <input
                          type="number"
                          className="matrix-input"
                          value={entry.prevElec}
                          onChange={(e) => onUpdateField(room.id, "prevElec", parseFloat(e.target.value) || 0)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="matrix-input matrix-input-primary"
                          value={entry.currElec}
                          onChange={(e) => onUpdateField(room.id, "currElec", parseFloat(e.target.value) || 0)}
                        />
                      </td>
                      <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontSize: 12 }}>
                        {elecUsage.toFixed(0)}
                      </td>
                      <td style={{ borderRight: "1px solid var(--color-border)", textAlign: "right", fontVariantNumeric: "tabular-nums", fontSize: 12, fontWeight: 500 }}>
                        {money.format(elecCost)}
                      </td>
                      <td>
                        <input
                          type="number"
                          className="matrix-input"
                          min={0}
                          max={20}
                          value={entry.waterOccupants}
                          onChange={(e) => onUpdateField(room.id, "waterOccupants", parseInt(e.target.value, 10) || 0)}
                        />
                      </td>
                      <td style={{ borderRight: "1px solid var(--color-border)", textAlign: "right", fontVariantNumeric: "tabular-nums", fontSize: 12 }}>
                        {money.format(waterCost)}
                      </td>
                      <td style={{ borderRight: "1px solid var(--color-border)", textAlign: "right", fontVariantNumeric: "tabular-nums", fontSize: 12 }}>
                        {money.format(wifiCost)}
                      </td>
                      <td>
                        <input
                          type="number"
                          className="matrix-input"
                          min={0}
                          max={10}
                          value={entry.vehicleCount}
                          onChange={(e) => onUpdateField(room.id, "vehicleCount", parseInt(e.target.value, 10) || 0)}
                        />
                      </td>
                      <td style={{ borderRight: "1px solid var(--color-border)", textAlign: "right", fontVariantNumeric: "tabular-nums", fontSize: 12 }}>
                        {money.format(vehicleCost)}
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums", fontSize: 13, color: "var(--color-fg)" }}>
                        {money.format(roomTotal)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            padding: "10px var(--space-3)",
            borderTop: "1px solid var(--color-border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "var(--text-xs)",
            color: "var(--color-fg-3)",
          }}
        >
          <span>Tổng số phòng tính tiền: <strong>{propertyRooms.length}</strong></span>
          <span style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-fg)" }}>
            Tổng doanh thu dịch vụ tháng {billingMonth}: <strong style={{ color: "var(--color-primary)" }}>{money.format(grandTotalServices)}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
