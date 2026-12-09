"use client";

import type { FormEvent } from "react";
import { motion } from "motion/react";
import { Buildings, Door, Drop, Lightning, Receipt, Trash, X } from "@phosphor-icons/react";
import { FluentDatePicker } from "../ui/fluent-date-picker";
import { money } from "../../utils/format";
import type { MeterReadingRow, UtilityType } from "../../modules/meters/meter.service";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";

type MeterReadingsTabProps = {
  loading: boolean;
  isOwner: boolean;
  readings: MeterReadingRow[];
  filterType: "all" | UtilityType;
  properties: PropertyRow[];
  readingFormRooms: RoomRow[];
  showAddReading: boolean;
  submittingReading: boolean;
  rPropId: string;
  rRoomId: string;
  rType: UtilityType;
  rPeriod: string;
  rPrev: string;
  rCurr: string;
  rPrice: string;
  onFilterChange: (f: "all" | UtilityType) => void;
  onPropChange: (pId: string) => void;
  onRoomChange: (rId: string) => void;
  onTypeChange: (t: UtilityType) => void;
  onPeriodChange: (p: string) => void;
  onPrevChange: (v: string) => void;
  onCurrChange: (v: string) => void;
  onPriceChange: (v: string) => void;
  onCloseAddReading: () => void;
  onCreateReading: (e: FormEvent) => void;
  onDeleteReading: (reading: MeterReadingRow) => void;
};

export function MeterReadingsTab({
  loading,
  isOwner,
  readings,
  filterType,
  properties,
  readingFormRooms,
  showAddReading,
  submittingReading,
  rPropId,
  rRoomId,
  rType,
  rPeriod,
  rPrev,
  rCurr,
  rPrice,
  onFilterChange,
  onPropChange,
  onRoomChange,
  onTypeChange,
  onPeriodChange,
  onPrevChange,
  onCurrChange,
  onPriceChange,
  onCloseAddReading,
  onCreateReading,
  onDeleteReading,
}: MeterReadingsTabProps) {
  const filteredReadings = readings.filter(
    (r) => filterType === "all" || r.utilityType === filterType,
  );

  return (
    <>
      {showAddReading && (
        <motion.div
          className="panel"
          initial={{ opacity: 0, y: -16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.98 }}
          style={{ marginBottom: "var(--space-3)" }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--space-2)" }}>
            <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 600, fontFamily: "var(--font-display)" }}>
              Ghi chỉ số mới
            </h2>
            <button type="button" className="btn-ghost" style={{ padding: "5px 10px" }} onClick={onCloseAddReading} aria-label="Đóng">
              <X size={14} />
            </button>
          </div>

          <form onSubmit={onCreateReading}>
            <div className="form-grid-3">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="r-prop">Chọn Nhà trọ *</label>
                <select
                  id="r-prop"
                  className="form-control"
                  value={rPropId}
                  onChange={(e) => onPropChange(e.target.value)}
                  required
                  autoFocus
                >
                  <option value="">-- Chọn nhà trọ --</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="r-room">Chọn Phòng *</label>
                <select
                  id="r-room"
                  className="form-control"
                  value={rRoomId}
                  onChange={(e) => onRoomChange(e.target.value)}
                  required
                  disabled={!rPropId}
                >
                  <option value="">{rPropId ? "-- Chọn phòng --" : "-- Hãy chọn nhà trọ trước --"}</option>
                  {readingFormRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      Phòng {r.roomNumber}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="r-type">Loại tiện ích *</label>
                <select
                  id="r-type"
                  className="form-control"
                  value={rType}
                  onChange={(e) => onTypeChange(e.target.value as UtilityType)}
                >
                  <option value="electricity">Điện (kWh)</option>
                  <option value="water">Nước (m³)</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="r-period">Kỳ hóa đơn (Ngày 01 đầu tháng) *</label>
                <FluentDatePicker
                  id="r-period"
                  mode="date"
                  value={rPeriod}
                  onChange={onPeriodChange}
                  placeholder="Chọn ngày lập kỳ"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="r-prev">Chỉ số cũ *</label>
                <input
                  id="r-prev"
                  type="number"
                  step="0.001"
                  min="0"
                  className="form-control"
                  placeholder="VD: 100"
                  value={rPrev}
                  onChange={(e) => onPrevChange(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="r-curr">Chỉ số mới *</label>
                <input
                  id="r-curr"
                  type="number"
                  step="0.001"
                  min="0"
                  className="form-control"
                  placeholder="VD: 150"
                  value={rCurr}
                  onChange={(e) => onCurrChange(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="r-price">Đơn giá áp dụng (VND) *</label>
                <input
                  id="r-price"
                  type="number"
                  min="0"
                  className="form-control"
                  placeholder="VD: 3500"
                  value={rPrice}
                  onChange={(e) => onPriceChange(e.target.value)}
                  required
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: "var(--space-2)" }}>
              <button type="button" className="btn-ghost" onClick={onCloseAddReading}>
                Hủy
              </button>
              <button type="submit" className="btn-primary" disabled={submittingReading}>
                {submittingReading ? "Đang lưu..." : "Lưu chỉ số"}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: "var(--space-2)" }}>
        <button
          type="button"
          className={filterType === "all" ? "btn-primary" : "btn-ghost"}
          style={{ padding: "4px 12px", fontSize: "var(--text-xs)" }}
          onClick={() => onFilterChange("all")}
        >
          Tất cả
        </button>
        <button
          type="button"
          className={filterType === "electricity" ? "btn-primary" : "btn-ghost"}
          style={{ padding: "4px 12px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
          onClick={() => onFilterChange("electricity")}
        >
          <Lightning size={12} weight="fill" /> Điện
        </button>
        <button
          type="button"
          className={filterType === "water" ? "btn-primary" : "btn-ghost"}
          style={{ padding: "4px 12px", fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 4 }}
          onClick={() => onFilterChange("water")}
        >
          <Drop size={12} weight="fill" /> Nước
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: "var(--space-3)" }}>
          <div className="skeleton" style={{ height: 40, marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 40 }} />
        </div>
      ) : filteredReadings.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <Receipt size={28} />
            </div>
            <p className="text-muted" style={{ margin: 0 }}>
              Chưa có bản ghi chỉ số nào.
            </p>
          </div>
        </div>
      ) : (
        <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Phòng / Nhà</th>
                  <th>Loại</th>
                  <th>Kỳ tính</th>
                  <th>Chỉ số cũ</th>
                  <th>Chỉ số mới</th>
                  <th>Tiêu thụ</th>
                  <th>Đơn giá</th>
                  <th>Thành tiền</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredReadings.map((reading) => {
                  const usage = Number(reading.currentValue) - Number(reading.previousValue);
                  const cost = usage * reading.unitPriceSnapshot;
                  return (
                    <tr key={reading.id}>
                      <td style={{ fontWeight: 600 }}>
                        <span style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <Door size={13} style={{ color: "var(--color-fg-3)" }} />
                            Phòng {reading.roomNumber}
                          </span>
                          <span style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 4 }}>
                            <Buildings size={11} />
                            {reading.propertyName}
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className="badge" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          {reading.utilityType === "electricity" ? (
                            <>
                              <Lightning size={10} weight="fill" /> Điện
                            </>
                          ) : (
                            <>
                              <Drop size={10} weight="fill" /> Nước
                            </>
                          )}
                        </span>
                      </td>
                      <td className="text-muted">{reading.billingPeriod}</td>
                      <td style={{ fontVariantNumeric: "tabular-nums" }}>{reading.previousValue}</td>
                      <td style={{ fontVariantNumeric: "tabular-nums" }}>{reading.currentValue}</td>
                      <td style={{ fontWeight: 600, color: "var(--color-primary)" }}>
                        {usage.toFixed(1)} {reading.utilityType === "electricity" ? "kWh" : "m³"}
                      </td>
                      <td style={{ fontVariantNumeric: "tabular-nums" }}>{money.format(reading.unitPriceSnapshot)}</td>
                      <td style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{money.format(cost)}</td>
                      <td style={{ textAlign: "right" }}>
                        {isOwner && (
                          <button
                            type="button"
                            className="btn-ghost"
                            style={{ padding: "4px 8px" }}
                            onClick={() => onDeleteReading(reading)}
                            title="Xóa chỉ số"
                          >
                            <Trash size={12} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </>
  );
}
