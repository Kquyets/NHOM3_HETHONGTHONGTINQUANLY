"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowsClockwise,
  Buildings,
  CheckCircle,
  FileText,
  House,
  PencilSimple,
  QrCode,
  WarningCircle,
  Wrench,
} from "@phosphor-icons/react";

import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import { PrintableInvoiceModal } from "../invoices/printable-invoice-modal";
import { PrintableContractModal } from "../contracts/printable-contract-modal";
import { ElectronicSignatureModal } from "../contracts/electronic-signature-modal";
import { MeterPhotoOcrModal } from "../meters/meter-photo-ocr-modal";
import { PrintableCt01Modal } from "./printable-ct01-modal";
import { PortalOverviewCards } from "./portal-overview-cards";
import {
  formatBillingPeriod,
  PortalInvoicesSection,
  PortalMaintenanceSection,
  PortalMetersSection,
} from "./portal-sections";
import { TenantMaintenanceModal, TenantVietQrModal } from "./portal-qr-maintenance-modals";
import { TenantProfileModal } from "./portal-profile-modal";
import { ConfirmDialog } from "../ui/confirm-dialog";
import type { InvoiceDetail } from "../../modules/invoices/invoice.service";
import type { TenantPortalData, TenantProfile } from "../../modules/tenant-portal/tenant-portal.service";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type {
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceRow,
} from "../../modules/maintenance/maintenance.service";
import { formatPhoneNumber, money } from "../../utils/format";

export function TenantPortalView() {
  const { user } = useAuth();
  const [data, setData] = useState<TenantPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | undefined>(undefined);

  const [maintenanceRequests, setMaintenanceRequests] = useState<MaintenanceRow[]>([]);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [submittingMnt, setSubmittingMnt] = useState(false);
  const [cancellingMntId, setCancellingMntId] = useState<string | null>(null);
  const [mTitle, setMTitle] = useState("");
  const [mCategory, setMCategory] = useState<MaintenanceCategory>("plumbing");
  const [mPriority, setMPriority] = useState<MaintenancePriority>("medium");
  const [mDescription, setMDescription] = useState("");
  const [mPhotoUrl, setMPhotoUrl] = useState("");

  const [invSearch, setInvSearch] = useState("");
  const [invStatusFilter, setInvStatusFilter] = useState<string>("all");
  const [invPage, setInvPage] = useState(1);
  const INV_PAGE_SIZE = 5;

  const [profileError, setProfileError] = useState<string | null>(null);
  const [mntError, setMntError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [qrInvoice, setQrInvoice] = useState<InvoiceDetail | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notifyingPayment, setNotifyingPayment] = useState(false);
  const [paymentSuccessToast, setPaymentSuccessToast] = useState<string | null>(null);
  const [confirmCancelMntId, setConfirmCancelMntId] = useState<string | null>(null);

  const [printInvoice, setPrintInvoice] = useState<InvoiceDetail | null>(null);
  const [printContract, setPrintContract] = useState<ContractRow | null>(null);
  const [signContract, setSignContract] = useState<ContractRow | null>(null);
  const [showMeterOcrModal, setShowMeterOcrModal] = useState(false);
  const [showCt01Modal, setShowCt01Modal] = useState(false);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [submittingProfile, setSubmittingProfile] = useState(false);
  const [pFullName, setPFullName] = useState("");
  const [pPhone, setPPhone] = useState("");
  const [pBirthDate, setPBirthDate] = useState("");
  const [pCitizenId, setPCitizenId] = useState("");
  const [pHometown, setPHometown] = useState("");
  const [pVehicleNumber, setPVehicleNumber] = useState("");
  const [pEmergencyName, setPEmergencyName] = useState("");
  const [pEmergencyPhone, setPEmergencyPhone] = useState("");
  const [pIdCardFrontUrl, setPIdCardFrontUrl] = useState("");
  const [pIdCardBackUrl, setPIdCardBackUrl] = useState("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowProfileModal(false);
        setShowMaintenanceModal(false);
        setQrInvoice(null);
        setPrintInvoice(null);
        setPrintContract(null);
        setShowCt01Modal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (showProfileModal) setProfileError(null);
  }, [showProfileModal]);

  useEffect(() => {
    if (showMaintenanceModal) setMntError(null);
  }, [showMaintenanceModal]);

  const handleImageFileChange = (
    e: ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void,
    errorSetter?: (err: string | null) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      if (errorSetter) errorSetter("Kích thước ảnh tối đa là 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setter(reader.result);
        if (errorSetter) errorSetter(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const loadData = useCallback(async (roomId?: string) => {
    try {
      setLoading(true);
      setError(null);
      const url = roomId ? `/api/tenant-portal?roomId=${encodeURIComponent(roomId)}` : "/api/tenant-portal";
      const res = await apiClient<TenantPortalData>(url);
      setData(res);

      if (res.tenant) {
        setPFullName(res.tenant.fullName || "");
        setPPhone(res.tenant.phone || "");
        setPBirthDate(res.tenant.birthDate || "");
        setPCitizenId(res.tenant.citizenId || "");
        setPHometown(res.tenant.hometown || "");
        setPVehicleNumber(res.tenant.vehicleNumber || "");
        setPEmergencyName(res.tenant.emergencyContactName || "");
        setPEmergencyPhone(res.tenant.emergencyContactPhone || "");
        setPIdCardFrontUrl(res.tenant.idCardFrontUrl || "");
        setPIdCardBackUrl(res.tenant.idCardBackUrl || "");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải thông tin cổng khách thuê.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMaintenance = useCallback(async () => {
    try {
      const res = await apiClient<{ requests: MaintenanceRow[] }>("/api/maintenance");
      setMaintenanceRequests(res.requests);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadData(selectedRoomId);
    void loadMaintenance();
  }, [loadData, loadMaintenance, selectedRoomId]);

  const handleCreateMaintenance = async (e: FormEvent) => {
    e.preventDefault();
    if (!data?.stay) return;
    try {
      setSubmittingMnt(true);
      await apiClient("/api/maintenance", {
        method: "POST",
        body: JSON.stringify({
          roomId: data.stay.roomId,
          title: mTitle.trim(),
          category: mCategory,
          priority: mPriority,
          description: mDescription.trim(),
          photoUrl: mPhotoUrl.trim() || undefined,
        }),
      });
      setShowMaintenanceModal(false);
      setMTitle("");
      setMDescription("");
      setMPhotoUrl("");
      await loadMaintenance();
    } catch (err) {
      setMntError(err instanceof Error ? err.message : "Gửi yêu cầu sửa chữa thất bại.");
    } finally {
      setSubmittingMnt(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingProfile(true);
      await apiClient<{ tenant: TenantProfile }>("/api/tenant-portal", {
        method: "PUT",
        body: JSON.stringify({
          fullName: pFullName.trim(),
          phone: pPhone.trim() || null,
          birthDate: pBirthDate || null,
          citizenId: pCitizenId.trim() || null,
          hometown: pHometown.trim() || null,
          vehicleNumber: pVehicleNumber.trim() || null,
          emergencyContactName: pEmergencyName.trim() || null,
          emergencyContactPhone: pEmergencyPhone.trim() || null,
          idCardFrontUrl: pIdCardFrontUrl.trim() || null,
          idCardBackUrl: pIdCardBackUrl.trim() || null,
        }),
      });
      setShowProfileModal(false);
      await loadData(selectedRoomId);
      setPaymentSuccessToast("Cập nhật hồ sơ cá nhân & tạm trú thành công!");
      setTimeout(() => setPaymentSuccessToast(null), 5000);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : "Cập nhật hồ sơ thất bại.");
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleNotifyPayment = async (invoiceId: string) => {
    try {
      setNotifyingPayment(true);
      setPaymentError(null);
      const res = await apiClient<{ success: boolean; message: string }>("/api/tenant-portal", {
        method: "POST",
        body: JSON.stringify({ action: "notify-payment", invoiceId }),
      });
      setQrInvoice(null);
      setPaymentSuccessToast(res.message);
      setTimeout(() => setPaymentSuccessToast(null), 6000);
    } catch (err: unknown) {
      setPaymentError(err instanceof Error ? err.message : "Không thể gửi thông báo chuyển khoản.");
    } finally {
      setNotifyingPayment(false);
    }
  };

  const executeCancelMaintenance = async () => {
    if (!confirmCancelMntId) return;
    const requestId = confirmCancelMntId;
    try {
      setCancellingMntId(requestId);
      await apiClient(`/api/maintenance/${requestId}`, { method: "DELETE" });
      setConfirmCancelMntId(null);
      await loadMaintenance();
      setPaymentSuccessToast("Đã hủy yêu cầu sửa chữa thành công.");
      setTimeout(() => setPaymentSuccessToast(null), 4000);
    } catch (err) {
      setConfirmCancelMntId(null);
      setPaymentSuccessToast(err instanceof Error ? err.message : "Không thể hủy yêu cầu.");
      setTimeout(() => setPaymentSuccessToast(null), 4000);
    } finally {
      setCancellingMntId(null);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // fallback
    }
  };

  const { tenant, stay, stays, contract, invoices, meters } = data || {
    tenant: null, stay: null, stays: [], contract: null, invoices: [], meters: [],
  };

  const unpaidInvoices = invoices.filter((inv) => inv.status === "issued" || inv.status === "partially_paid");
  const urgentInvoice = unpaidInvoices[0] ?? null;

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (invStatusFilter !== "all" && inv.status !== invStatusFilter) return false;
      if (invSearch.trim()) {
        const q = invSearch.toLowerCase();
        const period = formatBillingPeriod(inv.billingPeriodStart).toLowerCase();
        const room = `phòng ${inv.roomNumber}`.toLowerCase();
        if (!period.includes(q) && !room.includes(q) && !inv.roomNumber.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [invoices, invSearch, invStatusFilter]);

  const totalInvPages = Math.max(1, Math.ceil(filteredInvoices.length / INV_PAGE_SIZE));
  const paginatedInvoices = useMemo(() => {
    const start = (invPage - 1) * INV_PAGE_SIZE;
    return filteredInvoices.slice(start, start + INV_PAGE_SIZE);
  }, [filteredInvoices, invPage]);

  if (loading) {
    return (
      <main className="main-container">
        <div style={{ display: "grid", gap: "var(--space-3)" }}>
          <div className="skeleton" style={{ height: 140, borderRadius: "var(--radius-lg)" }} />
          <div className="stats-grid">
            {[0, 1, 2].map((i) => <div key={i} className="stat-card skeleton" style={{ minHeight: 110 }} />)}
          </div>
          <div className="card skeleton" style={{ height: 260 }} />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-container">
        <div className="card" style={{ padding: "var(--space-4)", textAlign: "center", maxWidth: 460, margin: "40px auto" }}>
          <div style={{ color: "#ef4444", marginBottom: 12, display: "flex", justifyContent: "center" }}>
            <WarningCircle size={44} weight="fill" />
          </div>
          <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: "0 0 8px" }}>Không thể tải dữ liệu cổng khách thuê</h2>
          <p className="text-muted" style={{ margin: "0 0 16px", fontSize: "var(--text-sm)", lineHeight: 1.5 }}>{error}</p>
          <button type="button" className="btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: 6, margin: "0 auto" }} onClick={() => void loadData(selectedRoomId)}>
            <ArrowsClockwise size={16} /> Thử lại
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="main-container">
      <AnimatePresence>
        {paymentSuccessToast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ padding: "12px 18px", borderRadius: "10px", backgroundColor: "rgba(16, 185, 129, 0.15)", color: "#059669", border: "1px solid rgba(16, 185, 129, 0.3)", fontSize: "var(--text-sm)", fontWeight: 600, display: "flex", alignItems: "center", gap: 8, marginBottom: "var(--space-3)" }}
          >
            <CheckCircle size={20} weight="fill" /> <span>{paymentSuccessToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Welcome Banner */}
      <motion.div
        className="card"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ background: "linear-gradient(135deg, rgba(37, 99, 235, 0.12) 0%, rgba(16, 185, 129, 0.08) 100%)", borderColor: "rgba(37, 99, 235, 0.25)", padding: "var(--space-3)", marginBottom: "var(--space-3)" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 8px", background: "rgba(37, 99, 235, 0.15)", borderRadius: 12, fontSize: "var(--text-xs)", color: "var(--color-primary)", fontWeight: 600, marginBottom: 6 }}>
              <House size={12} weight="bold" /> Cổng thông tin Khách thuê
            </div>
            <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 700, margin: "2px 0 6px" }}>Xin chào, {tenant?.fullName || user?.email || "Bạn"}!</h1>
            <p className="text-muted" style={{ margin: 0, fontSize: "var(--text-sm)" }}>
              {stay ? <>Bạn đang thuê <strong>Phòng {stay.roomNumber}</strong> tại <strong>{stay.propertyName}</strong></> : "Chào mừng bạn đến với hệ thống quản lý phòng trọ trực tuyến."}
            </p>
            {stays && stays.length > 1 && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--color-fg-3)", textTransform: "uppercase" }}>Phòng đang xem:</span>
                <select className="form-control" style={{ padding: "4px 8px", fontSize: "var(--text-xs)", height: "auto", fontWeight: 600, width: "auto" }} value={stay?.roomId || ""} onChange={(e) => setSelectedRoomId(e.target.value)}>
                  {stays.map((s) => (
                    <option key={s.roomId} value={s.roomId}>
                      {s.propertyName} - Phòng {s.roomNumber} {s.contractStatus === "active" ? "(Đang hiệu lực)" : "(Đã kết thúc)"}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" className="btn-secondary" style={{ fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 5 }} onClick={() => setShowProfileModal(true)} title="Cập nhật CCCD, quê quán, biển số xe">
              <PencilSimple size={14} /> Sửa hồ sơ tạm trú
            </button>
            {contract && (
              <button type="button" className="btn-secondary" style={{ fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 5 }} onClick={() => setPrintContract(contract)} title="Xem & In Hợp đồng thuê chuẩn A4">
                <FileText size={14} /> Xem &amp; In Hợp đồng
              </button>
            )}
            {stay && (
              <button type="button" className="btn-primary" style={{ fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 5 }} onClick={() => setShowMaintenanceModal(true)}>
                <Wrench size={14} /> Báo sự cố
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {!stay && (
        <div className="card" style={{ textAlign: "center", padding: "var(--space-4) var(--space-2)", marginBottom: "var(--space-3)" }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(37,99,235,0.1)", color: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto var(--space-2)" }}>
            <Buildings size={28} />
          </div>
          <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 600, marginBottom: 8 }}>Tài khoản chưa liên kết với phòng trọ</h2>
          <p className="text-muted" style={{ maxWidth: 460, margin: "0 auto var(--space-2)", fontSize: "var(--text-sm)", lineHeight: 1.6 }}>
            Vui lòng cung cấp Số điện thoại (<strong>{tenant?.phone ? formatPhoneNumber(tenant.phone) : (user?.email || "của bạn")}</strong>) cho Chủ nhà / Quản lý để được thêm vào hợp đồng phòng trọ. Sau khi được thêm, bạn sẽ thấy thông tin phòng, chỉ số điện nước và hóa đơn hàng tháng tại đây.
          </p>
          <button type="button" className="btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: 6 }} onClick={() => setShowProfileModal(true)}>
            <PencilSimple size={14} /> Cập nhật số điện thoại &amp; hồ sơ
          </button>
        </div>
      )}

      {urgentInvoice && urgentInvoice.status !== "paid" && urgentInvoice.status !== "cancelled" && (
        <motion.div
          className="card"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{ background: "linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(249, 115, 22, 0.08) 100%)", borderColor: "rgba(239, 68, 68, 0.35)", marginBottom: "var(--space-3)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, padding: "var(--space-3)" }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--color-danger, #ef4444)", fontWeight: 700, fontSize: "var(--text-xs)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              <WarningCircle size={16} weight="bold" /> Hóa đơn cần thanh toán
            </div>
            <div style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: "4px 0" }}>
              {formatBillingPeriod(urgentInvoice.billingPeriodStart)} • Phòng {urgentInvoice.roomNumber}
            </div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>
              Hạn nộp tiền: <strong>{urgentInvoice.dueDate || "Ngày 10 cùng tháng"}</strong>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)" }}>Số tiền còn nợ:</div>
              <div style={{ fontSize: "var(--text-xl)", fontWeight: 800, color: "var(--color-danger, #ef4444)", fontFamily: "var(--font-mono)" }}>
                {money.format(Math.max(0, urgentInvoice.totalAmount - (urgentInvoice.paidAmount || 0)))}
              </div>
            </div>
            <button type="button" className="btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 16px", fontSize: "var(--text-sm)", boxShadow: "0 4px 14px rgba(37, 99, 235, 0.3)" }} onClick={() => setQrInvoice(urgentInvoice)}>
              <QrCode size={18} weight="bold" /> Quét mã VietQR trả tiền
            </button>
          </div>
        </motion.div>
      )}

      {stay && (
        <PortalOverviewCards
          stay={stay}
          tenant={tenant}
          contract={contract}
          copiedKey={copiedKey}
          onCopy={(t, k) => void handleCopy(t, k)}
          onOpenContract={setPrintContract}
          onOpenSignContract={setSignContract}
          onOpenCt01={() => setShowCt01Modal(true)}
          onOpenProfile={() => setShowProfileModal(true)}
        />
      )}

      <PortalInvoicesSection
        totalInvoicesCount={invoices.length}
        filteredCount={filteredInvoices.length}
        paginatedInvoices={paginatedInvoices}
        invSearch={invSearch}
        onSearchChange={(val) => { setInvSearch(val); setInvPage(1); }}
        invStatusFilter={invStatusFilter}
        onStatusFilterChange={(val) => { setInvStatusFilter(val); setInvPage(1); }}
        invPage={invPage}
        totalInvPages={totalInvPages}
        pageSize={INV_PAGE_SIZE}
        onPageChange={setInvPage}
        onOpenQr={setQrInvoice}
        onOpenPrint={setPrintInvoice}
      />

      <PortalMetersSection
        meters={meters}
        hasStay={Boolean(stay)}
        onOpenPhotoOcr={() => setShowMeterOcrModal(true)}
      />

      <PortalMaintenanceSection
        hasStay={Boolean(stay)}
        requests={maintenanceRequests}
        cancellingId={cancellingMntId}
        onOpenCreate={() => setShowMaintenanceModal(true)}
        onCancel={setConfirmCancelMntId}
      />

      <AnimatePresence>
        {qrInvoice && (
          <TenantVietQrModal
            invoice={qrInvoice}
            copiedKey={copiedKey}
            onCopy={(t, k) => void handleCopy(t, k)}
            paymentError={paymentError}
            notifyingPayment={notifyingPayment}
            onNotifyPayment={(id) => void handleNotifyPayment(id)}
            onClose={() => setQrInvoice(null)}
          />
        )}
        {showProfileModal && (
          <TenantProfileModal
            stay={stay}
            profileError={profileError}
            submitting={submittingProfile}
            pFullName={pFullName} setPFullName={setPFullName}
            pPhone={pPhone} setPPhone={setPPhone}
            pCitizenId={pCitizenId} setPCitizenId={setPCitizenId}
            pBirthDate={pBirthDate} setPBirthDate={setPBirthDate}
            pHometown={pHometown} setPHometown={setPHometown}
            pVehicleNumber={pVehicleNumber} setPVehicleNumber={setPVehicleNumber}
            pEmergencyName={pEmergencyName} setPEmergencyName={setPEmergencyName}
            pEmergencyPhone={pEmergencyPhone} setPEmergencyPhone={setPEmergencyPhone}
            pIdCardFrontUrl={pIdCardFrontUrl} setPIdCardFrontUrl={setPIdCardFrontUrl}
            pIdCardBackUrl={pIdCardBackUrl} setPIdCardBackUrl={setPIdCardBackUrl}
            onUploadFront={(e) => handleImageFileChange(e, setPIdCardFrontUrl, setProfileError)}
            onUploadBack={(e) => handleImageFileChange(e, setPIdCardBackUrl, setProfileError)}
            onOpenCt01={() => setShowCt01Modal(true)}
            onSubmit={handleSaveProfile}
            onClose={() => setShowProfileModal(false)}
          />
        )}
        {showMaintenanceModal && (
          <TenantMaintenanceModal
            roomNumber={stay?.roomNumber}
            mntError={mntError}
            submitting={submittingMnt}
            mTitle={mTitle} setMTitle={setMTitle}
            mCategory={mCategory} setMCategory={setMCategory}
            mPriority={mPriority} setMPriority={setMPriority}
            mDescription={mDescription} setMDescription={setMDescription}
            mPhotoUrl={mPhotoUrl} setMPhotoUrl={setMPhotoUrl}
            onImageUpload={(e) => handleImageFileChange(e, setMPhotoUrl, setMntError)}
            onSubmit={handleCreateMaintenance}
            onClose={() => setShowMaintenanceModal(false)}
          />
        )}
      </AnimatePresence>

      <PrintableInvoiceModal invoice={printInvoice} onClose={() => setPrintInvoice(null)} />
      {printContract && <PrintableContractModal contract={printContract} onClose={() => setPrintContract(null)} />}
      <AnimatePresence>
        {signContract && (
          <ElectronicSignatureModal
            contract={signContract}
            userRole={user?.role}
            onClose={() => setSignContract(null)}
            onSigned={() => void loadData(selectedRoomId)}
          />
        )}
        {showMeterOcrModal && stay && (
          <MeterPhotoOcrModal
            mode="tenant"
            defaultRoomId={stay.roomId}
            defaultRoomNumber={stay.roomNumber}
            onClose={() => setShowMeterOcrModal(false)}
            onSaved={(msg) => {
              setShowMeterOcrModal(false);
              setPaymentSuccessToast(msg);
              setTimeout(() => setPaymentSuccessToast(null), 6000);
            }}
          />
        )}
      </AnimatePresence>
      <PrintableCt01Modal isOpen={showCt01Modal} tenant={tenant} stay={stay} onClose={() => setShowCt01Modal(false)} />

      <ConfirmDialog
        open={Boolean(confirmCancelMntId)}
        title="Hủy yêu cầu sửa chữa"
        message="Bạn có chắc muốn hủy yêu cầu sửa chữa này không?"
        confirmLabel="Hủy yêu cầu"
        loading={Boolean(cancellingMntId)}
        onConfirm={() => void executeCancelMaintenance()}
        onCancel={() => setConfirmCancelMntId(null)}
      />
    </main>
  );
}
