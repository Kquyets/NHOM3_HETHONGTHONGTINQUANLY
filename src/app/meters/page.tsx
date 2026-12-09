"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Camera, CheckCircle, DownloadSimple, Plus, X } from "@phosphor-icons/react";
import { AppHeader } from "../../components/layout/app-header";
import { MeterMatrixTab, type MatrixEntry } from "../../components/meters/meter-matrix-tab";
import { MeterRatesTab } from "../../components/meters/meter-rates-tab";
import { MeterReadingsTab } from "../../components/meters/meter-readings-tab";
import { MeterPhotoOcrModal } from "../../components/meters/meter-photo-ocr-modal";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import type { MeterReadingRow, UtilityRateRow, UtilityType } from "../../modules/meters/meter.service";
import type { PropertyRow } from "../../modules/properties/property.service";
import type { RoomRow } from "../../modules/rooms/room.service";
import { exportTableToCsv } from "../../utils/export-csv";

export default function MetersPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"matrix" | "readings" | "rates">("matrix");
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [propertyRooms, setPropertyRooms] = useState<RoomRow[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const [billingMonth, setBillingMonth] = useState(new Date().toISOString().slice(0, 7));
  const [matrixData, setMatrixData] = useState<Record<string, MatrixEntry>>({});
  const [savingMatrix, setSavingMatrix] = useState(false);
  const [matrixSuccess, setMatrixSuccess] = useState<string | null>(null);

  const [readings, setReadings] = useState<MeterReadingRow[]>([]);
  const [rates, setRates] = useState<UtilityRateRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"all" | UtilityType>("all");

  const [showAddReading, setShowAddReading] = useState(false);
  const [submittingReading, setSubmittingReading] = useState(false);
  const [readingFormRooms, setReadingFormRooms] = useState<RoomRow[]>([]);
  const [rRoomId, setRRoomId] = useState("");
  const [rPropId, setRPropId] = useState("");
  const [rType, setRType] = useState<UtilityType>("electricity");
  const [rPeriod, setRPeriod] = useState("");
  const [rPrev, setRPrev] = useState("");
  const [rCurr, setRCurr] = useState("");
  const [rPrice, setRPrice] = useState("");

  const [showAddRate, setShowAddRate] = useState(false);
  const [submittingRate, setSubmittingRate] = useState(false);
  const [ratePropId, setRatePropId] = useState("");
  const [rateType, setRateType] = useState<UtilityType>("electricity");
  const [ratePrice, setRatePrice] = useState("");
  const [rateFrom, setRateFrom] = useState("");

  const [confirmDeleteReading, setConfirmDeleteReading] = useState<MeterReadingRow | null>(null);
  const [deletingReading, setDeletingReading] = useState(false);
  const [showPhotoOcrModal, setShowPhotoOcrModal] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [propsRes, readingsRes, ratesRes] = await Promise.all([
        apiClient<{ properties: PropertyRow[] }>("/api/properties"),
        apiClient<{ readings: MeterReadingRow[] }>("/api/meters"),
        apiClient<{ utilityRates: UtilityRateRow[] }>("/api/utility-rates"),
      ]);
      setProperties(propsRes.properties);
      if (propsRes.properties.length > 0 && !selectedPropertyId) {
        setSelectedPropertyId(propsRes.properties[0].id);
      }
      setReadings(readingsRes.readings);
      setRates(ratesRes.utilityRates);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu chỉ số.");
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role === "tenant") {
      router.replace("/");
      return;
    }
    void loadData();
  }, [user, authLoading, router, loadData]);

  useEffect(() => {
    if (!selectedPropertyId) return;
    const fetchRooms = async () => {
      try {
        setLoadingRooms(true);
        const res = await apiClient<{ rooms: RoomRow[] }>(`/api/properties/${selectedPropertyId}/rooms`);
        setPropertyRooms(res.rooms);

        const initialMatrix: Record<string, MatrixEntry> = {};
        res.rooms.forEach((room, idx) => {
          const pastReadings = readings.filter((r) => r.roomId === room.id && r.utilityType === "electricity");
          const lastReading = pastReadings[0];
          const prevVal = lastReading ? parseFloat(lastReading.currentValue) : 100 + idx * 50;
          initialMatrix[room.id] = {
            prevElec: prevVal,
            currElec: prevVal + (lastReading ? 35 : 40),
            waterOccupants: room.maxOccupants ?? 2,
            wifiCount: 1,
            vehicleCount: 1,
          };
        });
        setMatrixData(initialMatrix);
      } catch {
        setPropertyRooms([]);
      } finally {
        setLoadingRooms(false);
      }
    };
    void fetchRooms();
  }, [selectedPropertyId, readings]);

  const activeElecRate = rates.find((r) => r.propertyId === selectedPropertyId && r.utilityType === "electricity")?.unitPrice || 3800;
  const activeWaterRate = rates.find((r) => r.propertyId === selectedPropertyId && r.utilityType === "water")?.unitPrice || 120000;
  const fixedWifiRate = 180000;
  const fixedVehicleRate = 120000;

  const handleSaveBulkMatrix = async () => {
    if (!selectedPropertyId) return;
    try {
      setSavingMatrix(true);
      setError(null);
      setMatrixSuccess(null);
      const billingPeriod = `${billingMonth}-01`;
      const items = propertyRooms.map((r) => {
        const entry = matrixData[r.id] || { prevElec: 0, currElec: 0 };
        return {
          roomId: r.id,
          utilityType: "electricity" as UtilityType,
          previousValue: entry.prevElec,
          currentValue: entry.currElec,
          unitPriceSnapshot: activeElecRate,
        };
      });

      await apiClient("/api/meters", {
        method: "POST",
        body: JSON.stringify({ propertyId: selectedPropertyId, billingPeriod, items }),
      });

      setMatrixSuccess(`Đã lưu thành công chỉ số & dịch vụ cho ${items.length} phòng trong tháng ${billingMonth}!`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lưu chỉ số hàng loạt thất bại.");
    } finally {
      setSavingMatrix(false);
    }
  };

  const handleCreateReading = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingReading(true);
      await apiClient("/api/meters", {
        method: "POST",
        body: JSON.stringify({
          roomId: rRoomId.trim(),
          propertyId: rPropId.trim(),
          utilityType: rType,
          billingPeriod: rPeriod,
          previousValue: Number(rPrev),
          currentValue: Number(rCurr),
          unitPriceSnapshot: Number(rPrice || 0),
        }),
      });
      setShowAddReading(false);
      setRRoomId("");
      setRPropId("");
      setRPrev("");
      setRCurr("");
      setRPrice("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lưu chỉ số thất bại.");
    } finally {
      setSubmittingReading(false);
    }
  };

  const handleCreateRate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingRate(true);
      await apiClient("/api/utility-rates", {
        method: "POST",
        body: JSON.stringify({
          propertyId: ratePropId.trim(),
          utilityType: rateType,
          unitPrice: Number(ratePrice),
          effectiveFrom: rateFrom,
        }),
      });
      setShowAddRate(false);
      setRatePropId("");
      setRatePrice("");
      setRateFrom("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tạo biểu giá thất bại.");
    } finally {
      setSubmittingRate(false);
    }
  };

  const executeDeleteReading = async () => {
    if (!confirmDeleteReading) return;
    try {
      setDeletingReading(true);
      await apiClient(`/api/meters/${confirmDeleteReading.id}`, { method: "DELETE" });
      setConfirmDeleteReading(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa bản ghi chỉ số.");
      setConfirmDeleteReading(null);
    } finally {
      setDeletingReading(false);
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

  const exportReadingsCSV = () => {
    if (readings.length === 0) return;
    const filtered = readings.filter((r) => filterType === "all" || r.utilityType === filterType);
    exportTableToCsv(
      `Chi_so_dien_nuoc_${new Date().toISOString().slice(0, 10)}`,
      ["Mã Bản Ghi", "Phòng", "Nhà trọ", "Loại dịch vụ", "Kỳ tính", "Chỉ số cũ", "Chỉ số mới", "Tiêu thụ", "Đơn vị", "Đơn giá (VND)", "Thành tiền (VND)"],
      filtered.map((r) => {
        const usage = Number(r.currentValue) - Number(r.previousValue);
        return [r.id, `P${r.roomNumber}`, r.propertyName, r.utilityType === "electricity" ? "Điện" : "Nước", r.billingPeriod, r.previousValue, r.currentValue, usage, r.utilityType === "electricity" ? "kWh" : "m3", r.unitPriceSnapshot, usage * r.unitPriceSnapshot];
      }),
    );
  };

  const exportMatrixCSV = () => {
    if (propertyRooms.length === 0) return;
    exportTableToCsv(
      `Bao_cao_dich_vu_${billingMonth}_${new Date().toISOString().slice(0, 10)}`,
      ["Phòng", "Điện cũ", "Điện mới", "Điện dùng (kWh)", "Tiền điện (VND)", "Số người dùng nước", "Tiền nước (VND)", "Tiền wifi (VND)", "Số xe", "Tiền giữ xe (VND)", "Tổng tiền dịch vụ (VND)"],
      propertyRooms.map((room) => {
        const entry = matrixData[room.id] || { prevElec: 0, currElec: 0, waterOccupants: 1, wifiCount: 1, vehicleCount: 1 };
        const elecUsage = Math.max(0, entry.currElec - entry.prevElec);
        const elecCost = elecUsage * activeElecRate;
        const waterCost = entry.waterOccupants * activeWaterRate;
        const wifiCost = entry.wifiCount * fixedWifiRate;
        const vehicleCost = entry.vehicleCount * fixedVehicleRate;
        return [`Phòng ${room.roomNumber}`, entry.prevElec, entry.currElec, elecUsage, elecCost, entry.waterOccupants, waterCost, wifiCost, entry.vehicleCount, vehicleCost, elecCost + waterCost + wifiCost + vehicleCost];
      }),
    );
  };

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="main-container">
        <motion.div className="page-title-row" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
          <div>
            <h1 className="page-title">Điện, Nước &amp; Dịch vụ</h1>
            <p className="page-desc">Nhập chỉ số hàng loạt cả tòa nhà, tính tiền điện nước, wifi, giữ xe theo tháng.</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" className="btn-secondary" onClick={() => setShowPhotoOcrModal(true)} disabled={properties.length === 0}>
              <Camera size={14} /> Chụp ảnh công tơ (AI)
            </button>
            {activeTab === "matrix" && (
              <>
                <button type="button" className="btn-secondary" onClick={exportMatrixCSV} disabled={propertyRooms.length === 0}>
                  <DownloadSimple size={14} /> Xuất Excel
                </button>
                <button type="button" className="btn-primary" onClick={handleSaveBulkMatrix} disabled={savingMatrix || propertyRooms.length === 0}>
                  <CheckCircle size={14} weight="bold" /> {savingMatrix ? "Đang lưu..." : "Lưu chỉ số cả nhà"}
                </button>
              </>
            )}
            {activeTab === "readings" && (
              <>
                <button type="button" className="btn-secondary" onClick={exportReadingsCSV} disabled={readings.length === 0}>
                  <DownloadSimple size={14} /> Xuất CSV
                </button>
                <button type="button" className={showAddReading ? "btn-secondary" : "btn-primary"} onClick={() => setShowAddReading(!showAddReading)}>
                  {showAddReading ? <X size={14} /> : <Plus size={14} weight="bold" />}
                  {showAddReading ? "Đóng" : "Ghi thủ công"}
                </button>
              </>
            )}
            {activeTab === "rates" && (
              <button type="button" className={showAddRate ? "btn-secondary" : "btn-primary"} onClick={() => setShowAddRate(!showAddRate)}>
                {showAddRate ? <X size={14} /> : <Plus size={14} weight="bold" />}
                {showAddRate ? "Đóng" : "Thêm đơn giá"}
              </button>
            )}
          </div>
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div className="alert-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ marginBottom: "var(--space-2)" }}>
              {error}
            </motion.div>
          )}
          {matrixSuccess && (
            <motion.div style={{ backgroundColor: "rgba(16, 185, 129, 0.1)", color: "var(--color-success)", border: "1px solid rgba(16, 185, 129, 0.25)", padding: "10px 14px", borderRadius: 8, fontSize: "var(--text-xs)", display: "flex", alignItems: "center", gap: 6, marginBottom: "var(--space-2)" }} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <CheckCircle size={16} weight="fill" />
              <span>{matrixSuccess}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ display: "flex", gap: 8, marginBottom: "var(--space-2)" }}>
          <button type="button" className={activeTab === "matrix" ? "btn-primary" : "btn-ghost"} style={{ padding: "6px 14px", fontSize: "var(--text-sm)" }} onClick={() => setActiveTab("matrix")}>
            Nhập chỉ số hàng loạt
          </button>
          <button type="button" className={activeTab === "rates" ? "btn-primary" : "btn-ghost"} style={{ padding: "6px 14px", fontSize: "var(--text-sm)" }} onClick={() => setActiveTab("rates")}>
            Đơn giá dịch vụ ({rates.length})
          </button>
          <button type="button" className={activeTab === "readings" ? "btn-primary" : "btn-ghost"} style={{ padding: "6px 14px", fontSize: "var(--text-sm)" }} onClick={() => setActiveTab("readings")}>
            Lịch sử chỉ số ({readings.length})
          </button>
        </div>

        {activeTab === "matrix" && (
          <MeterMatrixTab
            properties={properties}
            selectedPropertyId={selectedPropertyId}
            billingMonth={billingMonth}
            propertyRooms={propertyRooms}
            loadingRooms={loadingRooms}
            matrixData={matrixData}
            activeElecRate={activeElecRate}
            activeWaterRate={activeWaterRate}
            fixedWifiRate={fixedWifiRate}
            fixedVehicleRate={fixedVehicleRate}
            onPropertyChange={setSelectedPropertyId}
            onBillingMonthChange={setBillingMonth}
            onUpdateField={(roomId, field, val) =>
              setMatrixData((prev) => ({
                ...prev,
                [roomId]: {
                  ...(prev[roomId] || { prevElec: 0, currElec: 0, waterOccupants: 1, wifiCount: 1, vehicleCount: 1 }),
                  [field]: val,
                },
              }))
            }
          />
        )}

        {activeTab === "rates" && (
          <MeterRatesTab
            loading={loading}
            rates={rates}
            properties={properties}
            showAddRate={showAddRate}
            submittingRate={submittingRate}
            ratePropId={ratePropId}
            rateType={rateType}
            ratePrice={ratePrice}
            rateFrom={rateFrom}
            onRatePropChange={setRatePropId}
            onRateTypeChange={setRateType}
            onRatePriceChange={setRatePrice}
            onRateFromChange={setRateFrom}
            onCloseAddRate={() => setShowAddRate(false)}
            onCreateRate={handleCreateRate}
          />
        )}

        {activeTab === "readings" && (
          <MeterReadingsTab
            loading={loading}
            isOwner={user?.role === "owner"}
            readings={readings}
            filterType={filterType}
            properties={properties}
            readingFormRooms={readingFormRooms}
            showAddReading={showAddReading}
            submittingReading={submittingReading}
            rPropId={rPropId}
            rRoomId={rRoomId}
            rType={rType}
            rPeriod={rPeriod}
            rPrev={rPrev}
            rCurr={rCurr}
            rPrice={rPrice}
            onFilterChange={setFilterType}
            onPropChange={async (pId) => {
              setRPropId(pId);
              if (pId) {
                try {
                  const res = await apiClient<{ rooms: RoomRow[] }>(`/api/properties/${pId}/rooms`);
                  setReadingFormRooms(res.rooms || []);
                  if (res.rooms?.length) setRRoomId(res.rooms[0].id);
                } catch {
                  setReadingFormRooms([]);
                  setRRoomId("");
                }
              } else {
                setReadingFormRooms([]);
                setRRoomId("");
              }
            }}
            onRoomChange={setRRoomId}
            onTypeChange={setRType}
            onPeriodChange={setRPeriod}
            onPrevChange={setRPrev}
            onCurrChange={setRCurr}
            onPriceChange={setRPrice}
            onCloseAddReading={() => setShowAddReading(false)}
            onCreateReading={handleCreateReading}
            onDeleteReading={setConfirmDeleteReading}
          />
        )}
      </main>

      <ConfirmDialog
        open={Boolean(confirmDeleteReading)}
        title="Xóa bản ghi chỉ số"
        message={`Bạn có chắc muốn xóa bản ghi chỉ số Phòng ${confirmDeleteReading?.roomNumber ?? ""} (${confirmDeleteReading?.billingPeriod ?? ""})?`}
        confirmLabel="Xóa chỉ số"
        loading={deletingReading}
        onConfirm={() => void executeDeleteReading()}
        onCancel={() => setConfirmDeleteReading(null)}
      />
      <AnimatePresence>
        {showPhotoOcrModal && (
          <MeterPhotoOcrModal
            mode="staff"
            properties={properties}
            defaultPropertyId={selectedPropertyId}
            onClose={() => setShowPhotoOcrModal(false)}
            onSaved={(msg) => {
              setShowPhotoOcrModal(false);
              setMatrixSuccess(msg);
              void loadData();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
