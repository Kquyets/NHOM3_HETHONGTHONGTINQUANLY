"use client";

import type { FormEvent, ReactNode } from "react";
import { motion } from "motion/react";
import { ListPlus, X } from "@phosphor-icons/react";
import { money } from "../../utils/format";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type { InvoiceItemType, PaymentMethod } from "../../modules/invoices/invoice.service";

export interface DraftInvoiceItem {
  itemType: InvoiceItemType;
  description: string;
  quantity: number;
  unitPriceSnapshot: number;
  amount: number;
}

export function InvoiceSlidePanel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <motion.div
      className="panel"
      initial={{ opacity: 0, y: -16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.98 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      style={{ marginBottom: "var(--space-3)" }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--space-2)" }}>
        <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 600, fontFamily: "var(--font-display)" }}>
          {title}
        </h2>
        <motion.button
          type="button"
          className="btn-ghost"
          style={{ padding: "5px 10px" }}
          onClick={onClose}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Đóng"
        >
          <X size={14} />
        </motion.button>
      </div>
      {children}
    </motion.div>
  );
}

interface CreateInvoicePanelProps {
  availableContracts: ContractRow[];
  cContractId: string;
  setCContractId: (value: string) => void;
  cPeriod: string;
  setCPeriod: (value: string) => void;
  cDueDate: string;
  setCDueDate: (value: string) => void;
  cItems: DraftInvoiceItem[];
  setCItems: (items: DraftInvoiceItem[]) => void;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function CreateInvoicePanel({
  availableContracts,
  cContractId,
  setCContractId,
  cPeriod,
  setCPeriod,
  cDueDate,
  setCDueDate,
  cItems,
  setCItems,
  submitting,
  onSubmit,
  onClose,
}: CreateInvoicePanelProps) {
  return (
    <InvoiceSlidePanel title="Tạo hóa đơn thu tiền" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div className="form-grid-3" style={{ marginBottom: "var(--space-2)" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="inv-contract">Chọn Hợp đồng / Phòng thuê *</label>
            <select
              id="inv-contract"
              className="form-control"
              value={cContractId}
              onChange={(e) => {
                const val = e.target.value;
                setCContractId(val);
                const found = availableContracts.find((c) => c.id === val);
                if (found) {
                  setCItems([
                    {
                      itemType: "rent",
                      description: `Tiền thuê Phòng ${found.roomNumber} - ${found.propertyName}`,
                      quantity: 1,
                      unitPriceSnapshot: found.monthlyRentSnapshot,
                      amount: found.monthlyRentSnapshot,
                    },
                  ]);
                }
              }}
              required
              autoFocus
            >
              <option value="">-- Chọn hợp đồng phòng thuê --</option>
              {availableContracts.map((c) => (
                <option key={c.id} value={c.id}>
                  Phòng {c.roomNumber} ({c.propertyName}) — {c.tenants?.[0]?.fullName || "Chưa có tên khách"} — {money.format(c.monthlyRentSnapshot)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="inv-period">Kỳ thu tiền (Ngày 01) *</label>
            <input id="inv-period" type="date" className="form-control" value={cPeriod} onChange={(e) => setCPeriod(e.target.value)} required />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="inv-due">Hạn nộp tiền</label>
            <input id="inv-due" type="date" className="form-control" value={cDueDate} onChange={(e) => setCDueDate(e.target.value)} />
          </div>
        </div>

        <div style={{ marginBottom: "var(--space-2)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>Chi tiết các khoản thu</span>
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: "3px 8px", fontSize: "var(--text-xs)" }}
              onClick={() => setCItems([...cItems, { itemType: "service", description: "", quantity: 1, unitPriceSnapshot: 0, amount: 0 }])}
            >
              <ListPlus size={13} /> Thêm mục
            </button>
          </div>
          {cItems.map((item, idx) => (
            <div key={idx} className="invoice-item-row-grid">
              <select
                className="form-control"
                value={item.itemType}
                onChange={(e) => {
                  const updated = [...cItems];
                  updated[idx] = { ...updated[idx], itemType: e.target.value as InvoiceItemType };
                  setCItems(updated);
                }}
              >
                <option value="rent">Tiền phòng</option>
                <option value="electricity">Tiền điện</option>
                <option value="water">Tiền nước</option>
                <option value="service">Dịch vụ</option>
                <option value="adjustment">Phụ thu</option>
              </select>
              <input
                type="text"
                className="form-control"
                placeholder="Mô tả khoản thu"
                value={item.description}
                onChange={(e) => {
                  const updated = [...cItems];
                  updated[idx] = { ...updated[idx], description: e.target.value };
                  setCItems(updated);
                }}
                required
              />
              <input
                type="number"
                min="1"
                className="form-control"
                placeholder="SL"
                value={item.quantity}
                onChange={(e) => {
                  const qty = Number(e.target.value);
                  const updated = [...cItems];
                  updated[idx] = { ...updated[idx], quantity: qty, amount: qty * updated[idx].unitPriceSnapshot };
                  setCItems(updated);
                }}
                required
              />
              <input
                type="number"
                min="0"
                className="form-control"
                placeholder="Đơn giá"
                value={item.unitPriceSnapshot}
                onChange={(e) => {
                  const price = Number(e.target.value);
                  const updated = [...cItems];
                  updated[idx] = { ...updated[idx], unitPriceSnapshot: price, amount: updated[idx].quantity * price };
                  setCItems(updated);
                }}
                required
              />
              <div style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontSize: "var(--text-sm)" }}>
                {money.format(item.amount)}
              </div>
              {cItems.length > 1 && (
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: 4 }}
                  onClick={() => setCItems(cItems.filter((_, i) => i !== idx))}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          ))}
          <div style={{ textAlign: "right", marginTop: 8, fontWeight: 700, fontSize: "var(--text-base)", color: "var(--color-primary)" }}>
            Tổng cộng: {money.format(cItems.reduce((sum, item) => sum + item.amount, 0))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Hủy</button>
          <motion.button type="submit" className="btn-primary" disabled={submitting} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            {submitting ? "Đang lưu..." : "Phát hành hóa đơn"}
          </motion.button>
        </div>
      </form>
    </InvoiceSlidePanel>
  );
}

interface RecordPaymentPanelProps {
  payAmount: string;
  setPayAmount: (value: string) => void;
  payMethod: PaymentMethod;
  setPayMethod: (value: PaymentMethod) => void;
  payRef: string;
  setPayRef: (value: string) => void;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function RecordPaymentPanel({
  payAmount,
  setPayAmount,
  payMethod,
  setPayMethod,
  payRef,
  setPayRef,
  submitting,
  onSubmit,
  onClose,
}: RecordPaymentPanelProps) {
  return (
    <InvoiceSlidePanel title="Ghi nhận thanh toán" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div className="form-grid-3">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="pay-amt">Số tiền thanh toán (VND) *</label>
            <input id="pay-amt" type="number" min="1000" className="form-control" placeholder="VD: 3.500.000đ" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required autoFocus />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="pay-meth">Phương thức *</label>
            <select id="pay-meth" className="form-control" value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
              <option value="bank_transfer">Chuyển khoản</option>
              <option value="cash">Tiền mặt</option>
              <option value="other">Khác</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="pay-ref">Mã tham chiếu / Ghi chú</label>
            <input id="pay-ref" type="text" className="form-control" placeholder="Mã giao dịch..." value={payRef} onChange={(e) => setPayRef(e.target.value)} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: "var(--space-2)" }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Hủy</button>
          <motion.button type="submit" className="btn-primary" disabled={submitting} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            {submitting ? "Đang ghi nhận..." : "Xác nhận đã thanh toán"}
          </motion.button>
        </div>
      </form>
    </InvoiceSlidePanel>
  );
}

interface BatchInvoicePanelProps {
  properties: Array<{ id: string; name: string }>;
  batchPropertyId: string;
  setBatchPropertyId: (value: string) => void;
  batchPeriod: string;
  setBatchPeriod: (value: string) => void;
  batchDueDate: string;
  setBatchDueDate: (value: string) => void;
  batchWater: number;
  setBatchWater: (value: number) => void;
  batchWifi: number;
  setBatchWifi: (value: number) => void;
  batchParking: number;
  setBatchParking: (value: number) => void;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function BatchInvoicePanel({
  properties,
  batchPropertyId,
  setBatchPropertyId,
  batchPeriod,
  setBatchPeriod,
  batchDueDate,
  setBatchDueDate,
  batchWater,
  setBatchWater,
  batchWifi,
  setBatchWifi,
  batchParking,
  setBatchParking,
  submitting,
  onSubmit,
  onClose,
}: BatchInvoicePanelProps) {
  return (
    <InvoiceSlidePanel title="Lập hóa đơn tự động cả nhà trọ" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <p style={{ fontSize: "var(--text-sm)", color: "var(--color-fg-2)", marginBottom: "var(--space-2)" }}>
          Hệ thống sẽ quét tất cả các hợp đồng còn hiệu lực, tự động đối chiếu số điện mới nhất và cộng định mức dịch vụ để lập hóa đơn một lần cho toàn bộ phòng trong nhà trọ.
        </p>

        <div className="form-grid-3" style={{ marginBottom: "var(--space-2)" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="b-prop">Chọn nhà trọ *</label>
            <select
              id="b-prop"
              className="form-control"
              value={batchPropertyId}
              onChange={(e) => setBatchPropertyId(e.target.value)}
              required
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="b-period">Kỳ hóa đơn (Ngày 01) *</label>
            <input
              id="b-period"
              type="date"
              className="form-control"
              value={batchPeriod}
              onChange={(e) => setBatchPeriod(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="b-due">Hạn thanh toán</label>
            <input
              id="b-due"
              type="date"
              className="form-control"
              value={batchDueDate}
              onChange={(e) => setBatchDueDate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-grid-3" style={{ marginBottom: "var(--space-2)" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="b-water">Tiền nước sinh hoạt (VND/người/tháng)</label>
            <input
              id="b-water"
              type="number"
              min="0"
              step="5000"
              className="form-control"
              value={batchWater}
              onChange={(e) => setBatchWater(Number(e.target.value))}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="b-wifi">Tiền Internet / Wifi (VND/phòng/tháng)</label>
            <input
              id="b-wifi"
              type="number"
              min="0"
              step="5000"
              className="form-control"
              value={batchWifi}
              onChange={(e) => setBatchWifi(Number(e.target.value))}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="b-parking">Tiền gửi xe (VND/xe/tháng)</label>
            <input
              id="b-parking"
              type="number"
              min="0"
              step="5000"
              className="form-control"
              value={batchParking}
              onChange={(e) => setBatchParking(Number(e.target.value))}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Hủy</button>
          <motion.button type="submit" className="btn-primary" disabled={submitting} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            {submitting ? "Đang xử lý..." : "Bắt đầu lập hóa đơn"}
          </motion.button>
        </div>
      </form>
    </InvoiceSlidePanel>
  );
}
