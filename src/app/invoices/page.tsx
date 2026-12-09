"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle, DownloadSimple, MagnifyingGlass, Plus, Sparkle, X } from "@phosphor-icons/react";

import { AppHeader } from "../../components/layout/app-header";
import { PrintableInvoiceModal } from "../../components/invoices/printable-invoice-modal";
import {
  BatchInvoicePanel,
  CreateInvoicePanel,
  RecordPaymentPanel,
  type DraftInvoiceItem,
} from "../../components/invoices/invoice-panels";
import { InvoiceDetailModal, VietQrModal } from "../../components/invoices/invoice-modals";
import {
  INVOICE_STATUS_CONFIG,
  InvoiceKpiCards,
  InvoiceTable,
} from "../../components/invoices/invoice-table";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import { exportTableToCsv } from "../../utils/export-csv";
import type {
  InvoiceDetail,
  InvoiceRow,
  InvoiceStatus,
  PaymentMethod,
} from "../../modules/invoices/invoice.service";
import type { ContractRow } from "../../modules/contracts/contract.service";

export default function InvoicesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | InvoiceStatus>("all");

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceDetail | null>(null);
  const [confirmDeleteInv, setConfirmDeleteInv] = useState<InvoiceRow | null>(null);
  const [deletingInv, setDeletingInv] = useState(false);

  const [properties, setProperties] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [availableContracts, setAvailableContracts] = useState<ContractRow[]>([]);

  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchPropertyId, setBatchPropertyId] = useState("");
  const [batchPeriod, setBatchPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [batchDueDate, setBatchDueDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-10`;
  });
  const [batchWater, setBatchWater] = useState(100000);
  const [batchWifi, setBatchWifi] = useState(50000);
  const [batchParking, setBatchParking] = useState(100000);
  const [submittingBatch, setSubmittingBatch] = useState(false);
  const [batchSuccessMsg, setBatchSuccessMsg] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [cContractId, setCContractId] = useState("");
  const [cPeriod, setCPeriod] = useState("");
  const [cDueDate, setCDueDate] = useState("");
  const [cItems, setCItems] = useState<DraftInvoiceItem[]>([
    { itemType: "rent", description: "Tiền thuê phòng", quantity: 1, unitPriceSnapshot: 0, amount: 0 },
  ]);

  const [payInvoiceId, setPayInvoiceId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("bank_transfer");
  const [payRef, setPayRef] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);

  const [qrInvoice, setQrInvoice] = useState<InvoiceRow | InvoiceDetail | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [printInvoice, setPrintInvoice] = useState<InvoiceRow | InvoiceDetail | null>(null);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback or ignore
    }
  };

  const loadInvoices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient<{ invoices: InvoiceRow[] }>("/api/invoices");
      setInvoices(res.invoices);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải danh sách hóa đơn.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace("/login"); return; }
    if (user.role === "tenant") { router.replace("/"); return; }
    void loadInvoices();

    async function loadPropertiesAndContracts() {
      try {
        const [pRes, cRes] = await Promise.all([
          apiClient<{ properties: Array<{ id: string; name: string }> }>("/api/properties"),
          apiClient<{ contracts: ContractRow[] }>("/api/contracts"),
        ]);
        if (pRes.properties && pRes.properties.length > 0) {
          setProperties(pRes.properties);
          setBatchPropertyId(pRes.properties[0].id);
        }
        if (cRes.contracts && cRes.contracts.length > 0) {
          setAvailableContracts(cRes.contracts.filter((c) => c.status === "active" || c.status === "draft"));
        }
      } catch {
        // ignore
      }
    }
    void loadPropertiesAndContracts();
  }, [user, authLoading, router, loadInvoices]);

  const handleBatchGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!batchPropertyId) return;
    try {
      setSubmittingBatch(true);
      setError(null);
      const res = await apiClient<{ generatedCount: number; skippedCount: number }>("/api/invoices/batch", {
        method: "POST",
        body: JSON.stringify({
          propertyId: batchPropertyId,
          billingPeriodStart: batchPeriod,
          dueDate: batchDueDate || null,
          waterPerPerson: Number(batchWater),
          wifiPerRoom: Number(batchWifi),
          parkingPerVehicle: Number(batchParking),
        }),
      });
      setBatchSuccessMsg(
        `Thành công! Đã tự động lập ${res.generatedCount} hóa đơn mới (${res.skippedCount} phòng đã có hóa đơn kỳ này nên được bỏ qua).`,
      );
      setShowBatchModal(false);
      await loadInvoices();
      setTimeout(() => setBatchSuccessMsg(null), 6000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lập hóa đơn tự động thất bại.");
    } finally {
      setSubmittingBatch(false);
    }
  };

  const viewInvoiceDetail = async (invoiceId: string) => {
    try {
      const res = await apiClient<{ invoice: InvoiceDetail }>(`/api/invoices/${invoiceId}`);
      setSelectedInvoice(res.invoice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải chi tiết hóa đơn.");
    }
  };

  const handleCreateInvoice = async (e: FormEvent) => {
    e.preventDefault();
    const total = cItems.reduce((sum, item) => sum + item.amount, 0);
    try {
      setSubmittingCreate(true);
      await apiClient("/api/invoices", {
        method: "POST",
        body: JSON.stringify({
          contractId: cContractId.trim(),
          billingPeriodStart: cPeriod,
          issueDate: null,
          dueDate: cDueDate || null,
          totalAmount: total,
          items: cItems,
        }),
      });
      setShowCreate(false);
      setCContractId("");
      setCPeriod("");
      setCDueDate("");
      setCItems([{ itemType: "rent", description: "Tiền thuê phòng", quantity: 1, unitPriceSnapshot: 0, amount: 0 }]);
      await loadInvoices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tạo hóa đơn thất bại.");
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!payInvoiceId) return;
    try {
      setSubmittingPay(true);
      await apiClient(`/api/invoices/${payInvoiceId}/payments`, {
        method: "POST",
        body: JSON.stringify({
          amount: Number(payAmount),
          method: payMethod,
          reference: payRef.trim() || null,
        }),
      });
      setPayInvoiceId(null);
      setPayAmount("");
      setPayRef("");
      await loadInvoices();
      if (selectedInvoice && selectedInvoice.id === payInvoiceId) {
        await viewInvoiceDetail(payInvoiceId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ghi nhận thanh toán thất bại.");
    } finally {
      setSubmittingPay(false);
    }
  };

  const executeDeleteInvoice = async () => {
    if (!confirmDeleteInv) return;
    try {
      setDeletingInv(true);
      await apiClient(`/api/invoices/${confirmDeleteInv.id}`, { method: "DELETE" });
      setConfirmDeleteInv(null);
      await loadInvoices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa hóa đơn.");
      setConfirmDeleteInv(null);
    } finally {
      setDeletingInv(false);
    }
  };

  if (authLoading || (!user && loading)) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="main-container">
          <div className="loading-indicator">
            <span className="spinner" role="status" aria-label="Đang tải" />
            Đang xác thực thông tin...
          </div>
        </main>
      </div>
    );
  }

  const currentYear = new Date().getFullYear();
  const monthsStrip = Array.from({ length: 12 }, (_, i) => {
    const m = String(i + 1).padStart(2, "0");
    return { key: `${currentYear}-${m}`, label: `T.${i + 1} ${currentYear}` };
  });

  const kpiInvoices = invoices.filter((inv) => {
    const matchMonth = selectedMonth === "all" || inv.billingPeriodStart.startsWith(selectedMonth);
    const matchProperty =
      selectedPropertyId === "all" ||
      inv.propertyName === selectedPropertyId ||
      properties.find((p) => p.id === selectedPropertyId)?.name === inv.propertyName;
    return matchMonth && matchProperty;
  });

  const filteredInvoices = kpiInvoices.filter((inv) => {
    const matchStatus = filterStatus === "all" || inv.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch =
      inv.roomNumber.toLowerCase().includes(q) ||
      inv.propertyName.toLowerCase().includes(q) ||
      (inv.tenantName && inv.tenantName.toLowerCase().includes(q)) ||
      (inv.tenantPhone && inv.tenantPhone.includes(search));
    return matchStatus && matchSearch;
  });

  const totalExpectedRevenue = kpiInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalCollectedRevenue = kpiInvoices.reduce((sum, inv) => sum + (inv.paidAmount ?? 0), 0);
  const totalRemainingDue = kpiInvoices.reduce((sum, inv) => {
    if (inv.status === "paid" || inv.status === "cancelled") return sum;
    return sum + Math.max(0, inv.totalAmount - (inv.paidAmount ?? 0));
  }, 0);
  const paidCount = kpiInvoices.filter((inv) => inv.status === "paid").length;
  const unpaidCount = kpiInvoices.filter((inv) => inv.status !== "paid" && inv.status !== "cancelled").length;

  const exportCSV = () => {
    if (invoices.length === 0) return;
    const headers = [
      "Mã Hóa Đơn", "Phòng", "Nhà trọ", "Kỳ thu tiền", "Hạn nộp",
      "Tổng tiền (VND)", "Đã thanh toán (VND)", "Còn lại (VND)", "Trạng thái",
    ];
    const rows = filteredInvoices.map((inv) => {
      const paid = inv.paidAmount ?? 0;
      return [
        inv.id, `P${inv.roomNumber}`, inv.propertyName, inv.billingPeriodStart,
        inv.dueDate || "", inv.totalAmount, paid, inv.totalAmount - paid,
        INVOICE_STATUS_CONFIG[inv.status].label,
      ];
    });
    exportTableToCsv(`Danh_sach_hoa_don_${new Date().toISOString().slice(0, 10)}`, headers, rows);
  };

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="main-container">
        <motion.div
          className="page-title-row"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <div>
            <h1 className="page-title">Hóa đơn &amp; Thanh toán</h1>
            <p className="page-desc">Quản lý hóa đơn thu tiền phòng, điện nước và lịch sử thanh toán.</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <motion.button
              type="button"
              className="btn-secondary"
              onClick={exportCSV}
              disabled={invoices.length === 0}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              title="Xuất danh sách hóa đơn ra file CSV"
            >
              <DownloadSimple size={14} /> Xuất CSV
            </motion.button>
            <motion.button
              type="button"
              className="btn-secondary"
              onClick={() => setShowBatchModal(true)}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              style={{ display: "flex", alignItems: "center", gap: 6 }}
              title="Tự động tính tiền phòng và dịch vụ cho cả nhà trọ"
            >
              <Sparkle size={14} weight="fill" style={{ color: "var(--color-primary)" }} />
              Lập HĐ tự động
            </motion.button>
            <motion.button
              type="button"
              className={showCreate ? "btn-secondary" : "btn-primary"}
              onClick={() => setShowCreate(!showCreate)}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              {showCreate ? <X size={14} /> : <Plus size={14} weight="bold" />}
              {showCreate ? "Đóng" : "Tạo hóa đơn"}
            </motion.button>
          </div>
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div className="alert-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }} style={{ marginBottom: "var(--space-2)" }}>
              {error}
            </motion.div>
          )}
          {batchSuccessMsg && (
            <motion.div
              style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#065f46",
                padding: "10px 14px",
                borderRadius: "var(--radius-md)",
                marginBottom: "var(--space-2)",
                fontSize: "var(--text-sm)",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <CheckCircle size={16} weight="fill" color="#10b981" />
              {batchSuccessMsg}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showCreate && (
            <CreateInvoicePanel
              availableContracts={availableContracts}
              cContractId={cContractId}
              setCContractId={setCContractId}
              cPeriod={cPeriod}
              setCPeriod={setCPeriod}
              cDueDate={cDueDate}
              setCDueDate={setCDueDate}
              cItems={cItems}
              setCItems={setCItems}
              submitting={submittingCreate}
              onSubmit={handleCreateInvoice}
              onClose={() => setShowCreate(false)}
            />
          )}
          {payInvoiceId && (
            <RecordPaymentPanel
              payAmount={payAmount}
              setPayAmount={setPayAmount}
              payMethod={payMethod}
              setPayMethod={setPayMethod}
              payRef={payRef}
              setPayRef={setPayRef}
              submitting={submittingPay}
              onSubmit={handleRecordPayment}
              onClose={() => setPayInvoiceId(null)}
            />
          )}
          {showBatchModal && (
            <BatchInvoicePanel
              properties={properties}
              batchPropertyId={batchPropertyId}
              setBatchPropertyId={setBatchPropertyId}
              batchPeriod={batchPeriod}
              setBatchPeriod={setBatchPeriod}
              batchDueDate={batchDueDate}
              setBatchDueDate={setBatchDueDate}
              batchWater={batchWater}
              setBatchWater={setBatchWater}
              batchWifi={batchWifi}
              setBatchWifi={setBatchWifi}
              batchParking={batchParking}
              setBatchParking={setBatchParking}
              submitting={submittingBatch}
              onSubmit={handleBatchGenerate}
              onClose={() => setShowBatchModal(false)}
            />
          )}
        </AnimatePresence>

        {/* Month Selector Strip */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, overflowX: "auto", paddingBottom: 8, marginBottom: "var(--space-2)", scrollbarWidth: "none" }}>
          <button
            type="button"
            className={selectedMonth === "all" ? "btn-primary" : "btn-ghost"}
            style={{ padding: "5px 12px", borderRadius: 20, fontSize: "var(--text-xs)", whiteSpace: "nowrap" }}
            onClick={() => setSelectedMonth("all")}
          >
            Tất cả tháng
          </button>
          {monthsStrip.map((m) => (
            <button
              key={m.key}
              type="button"
              className={selectedMonth === m.key ? "btn-primary" : "btn-ghost"}
              style={{
                padding: "5px 12px",
                borderRadius: 20,
                fontSize: "var(--text-xs)",
                whiteSpace: "nowrap",
                fontWeight: selectedMonth === m.key ? 700 : 500,
                border: selectedMonth === m.key ? "none" : "1px solid var(--color-border-subtle, rgba(0,0,0,0.1))",
              }}
              onClick={() => setSelectedMonth(m.key)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <InvoiceKpiCards
          totalExpectedRevenue={totalExpectedRevenue}
          totalCollectedRevenue={totalCollectedRevenue}
          totalRemainingDue={totalRemainingDue}
          paidCount={paidCount}
          kpiInvoicesCount={kpiInvoices.length}
          unpaidCount={unpaidCount}
          selectedMonth={selectedMonth}
        />

        {/* Filter & Search */}
        <div style={{ display: "flex", gap: 10, marginBottom: "var(--space-2)", flexWrap: "wrap", alignItems: "center" }}>
          {properties.length > 0 && (
            <div style={{ minWidth: 180 }}>
              <select className="form-control" value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)}>
                <option value="all">Tất cả nhà trọ</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          <div style={{ position: "relative", minWidth: 240, flex: 1 }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-fg-3)", display: "flex", pointerEvents: "none" }}>
              <MagnifyingGlass size={15} />
            </span>
            <input
              type="search"
              className="form-control"
              style={{ paddingLeft: 34 }}
              placeholder="Tìm theo phòng, người thuê hoặc SĐT..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(["all", "issued", "paid", "partially_paid", "draft", "cancelled"] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={filterStatus === s ? "btn-primary" : "btn-ghost"}
                style={{ padding: "4px 12px", fontSize: "var(--text-xs)" }}
                onClick={() => setFilterStatus(s)}
              >
                {s === "all" ? "Tất cả" : INVOICE_STATUS_CONFIG[s].label}
              </button>
            ))}
          </div>
        </div>

        <InvoiceTable
          loading={loading}
          invoices={filteredInvoices}
          userRole={user?.role}
          onViewDetail={(id) => void viewInvoiceDetail(id)}
          onOpenQr={setQrInvoice}
          onOpenPrint={setPrintInvoice}
          onStartPay={(id, due) => {
            setPayInvoiceId(id);
            setPayAmount(String(due));
          }}
          onDelete={setConfirmDeleteInv}
        />

        <AnimatePresence>
          {selectedInvoice && (
            <InvoiceDetailModal
              invoice={selectedInvoice}
              onClose={() => setSelectedInvoice(null)}
              onOpenQr={setQrInvoice}
              onOpenPrint={setPrintInvoice}
            />
          )}
          {qrInvoice && (
            <VietQrModal
              invoice={qrInvoice}
              copiedKey={copiedKey}
              onCopy={(text, key) => void handleCopy(text, key)}
              onClose={() => setQrInvoice(null)}
              onNavigateProperties={() => {
                setQrInvoice(null);
                router.push("/properties");
              }}
              onRecordPayment={(inv, remaining) => {
                setQrInvoice(null);
                setPayInvoiceId(inv.id);
                setPayAmount(String(remaining));
              }}
            />
          )}
        </AnimatePresence>

        <PrintableInvoiceModal invoice={printInvoice} onClose={() => setPrintInvoice(null)} />
        <ConfirmDialog
          open={Boolean(confirmDeleteInv)}
          title="Xóa hóa đơn nháp"
          message={`Bạn có chắc muốn xóa hóa đơn nháp Phòng ${confirmDeleteInv?.roomNumber ?? ""} (${confirmDeleteInv?.billingPeriodStart ?? ""})?`}
          confirmLabel="Xóa hóa đơn"
          loading={deletingInv}
          onConfirm={() => void executeDeleteInvoice()}
          onCancel={() => setConfirmDeleteInv(null)}
        />
      </main>
    </div>
  );
}
