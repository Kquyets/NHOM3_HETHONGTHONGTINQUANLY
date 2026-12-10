"use client";

import type { FormEvent } from "react";
import { motion } from "motion/react";
import { CurrencyDollar, Drop, Lightning, X } from "@phosphor-icons/react";
import { FluentDatePicker } from "../ui/fluent-date-picker";
import { money } from "../../utils/format";
import type { UtilityRateRow, UtilityType } from "../../modules/meters/meter.service";
import type { PropertyRow } from "../../modules/properties/property.service";

type MeterRatesTabProps = {
  loading: boolean;
  rates: UtilityRateRow[];
  properties: PropertyRow[];
  showAddRate: boolean;
  submittingRate: boolean;
  ratePropId: string;
  rateType: UtilityType;
  ratePrice: string;
  rateFrom: string;
  onRatePropChange: (id: string) => void;
  onRateTypeChange: (type: UtilityType) => void;
  onRatePriceChange: (price: string) => void;
  onRateFromChange: (date: string) => void;
  onCloseAddRate: () => void;
  onCreateRate: (e: FormEvent) => void;
};

export function MeterRatesTab({
  loading,
  rates,
  properties,
  showAddRate,
  submittingRate,
  ratePropId,
  rateType,
  ratePrice,
  rateFrom,
  onRatePropChange,
  onRateTypeChange,
  onRatePriceChange,
  onRateFromChange,
  onCloseAddRate,
  onCreateRate,
}: MeterRatesTabProps) {
  return (
    <>
      {showAddRate && (
        <motion.div
          className="panel"
          initial={{ opacity: 0, y: -16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.98 }}
          style={{ marginBottom: "var(--space-3)" }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--space-2)" }}>
            <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 600, fontFamily: "var(--font-display)" }}>
              Thêm đơn giá mới
            </h2>
            <button type="button" className="btn-ghost" style={{ padding: "5px 10px" }} onClick={onCloseAddRate} aria-label="Đóng">
              <X size={14} />
            </button>
          </div>

          <form onSubmit={onCreateRate}>
            <div className="form-grid-3">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="rate-prop">Chọn Nhà trọ *</label>
                <select
                  id="rate-prop"
                  className="form-control"
                  value={ratePropId}
                  onChange={(e) => onRatePropChange(e.target.value)}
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
                <label htmlFor="rate-type">Loại tiện ích *</label>
                <select
                  id="rate-type"
                  className="form-control"
                  value={rateType}
                  onChange={(e) => onRateTypeChange(e.target.value as UtilityType)}
                >
                  <option value="electricity">Điện (kWh)</option>
                  <option value="water">Nước (m³)</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="rate-price">Đơn giá (VND) *</label>
                <input
                  id="rate-price"
                  type="number"
                  min="0"
                  className="form-control"
                  placeholder="VD: 3500"
                  value={ratePrice}
                  onChange={(e) => onRatePriceChange(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="rate-from">Hiệu lực từ *</label>
                <FluentDatePicker
                  id="rate-from"
                  mode="date"
                  value={rateFrom}
                  onChange={onRateFromChange}
                  placeholder="Chọn ngày hiệu lực"
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: "var(--space-2)" }}>
              <button type="button" className="btn-ghost" onClick={onCloseAddRate}>
                Hủy
              </button>
              <button type="submit" className="btn-primary" disabled={submittingRate}>
                {submittingRate ? "Đang lưu..." : "Lưu đơn giá"}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {loading ? (
        <div className="card" style={{ padding: "var(--space-3)" }}>
          <div className="skeleton" style={{ height: 40 }} />
        </div>
      ) : rates.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <CurrencyDollar size={28} />
            </div>
            <p className="text-muted" style={{ margin: 0 }}>
              Chưa có biểu giá nào được thiết lập.
            </p>
          </div>
        </div>
      ) : (
        <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loại tiện ích</th>
                  <th>Đơn giá</th>
                  <th>Hiệu lực từ</th>
                  <th>Hiệu lực đến</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((rate) => (
                  <tr key={rate.id}>
                    <td style={{ fontWeight: 600 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        {rate.utilityType === "electricity" ? (
                          <>
                            <Lightning size={14} weight="fill" /> Điện (kWh)
                          </>
                        ) : (
                          <>
                            <Drop size={14} weight="fill" /> Nước (m³)
                          </>
                        )}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{money.format(rate.unitPrice)}</td>
                    <td className="text-muted">{rate.effectiveFrom}</td>
                    <td className="text-muted">{rate.effectiveTo ?? "Hiện tại"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </>
  );
}
