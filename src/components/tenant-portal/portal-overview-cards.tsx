"use client";

import {
  Bank,
  Buildings,
  Check,
  Copy,
  FileText,
  IdentificationCard,
  PenNib,
  PencilSimple,
} from "@phosphor-icons/react";
import { formatPhoneNumber, money } from "../../utils/format";
import { formatBankDisplayName } from "../../utils/vietqr";
import type { ContractRow } from "../../modules/contracts/contract.service";
import type { TenantPortalData } from "../../modules/tenant-portal/tenant-portal.service";

const formatDateVN = (d: string | null) => {
  if (!d) return "—";
  const parts = d.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

interface PortalOverviewCardsProps {
  stay: NonNullable<TenantPortalData["stay"]>;
  tenant: TenantPortalData["tenant"];
  contract: ContractRow | null;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  onOpenContract: (contract: ContractRow) => void;
  onOpenSignContract: (contract: ContractRow) => void;
  onOpenCt01: () => void;
  onOpenProfile: () => void;
}

export function PortalOverviewCards({
  stay,
  tenant,
  contract,
  copiedKey,
  onCopy,
  onOpenContract,
  onOpenSignContract,
  onOpenCt01,
  onOpenProfile,
}: PortalOverviewCardsProps) {
  return (
    <div className="portal-cards-grid">
      {/* Room info card */}
      <div className="card" style={{ padding: "18px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 36, height: 36, borderRadius: "var(--radius-md)", background: "rgba(37,99,235,0.1)", color: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Buildings size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: 0 }}>
                Thông tin phòng thuê
              </h2>
              {stay.contractStatus === "active" ? (
                <span className="badge ready" style={{ fontSize: "10px" }}>Hợp đồng hiệu lực</span>
              ) : stay.contractStatus === "terminated" ? (
                <span className="badge" style={{ fontSize: "10px" }}>Đã thanh lý</span>
              ) : stay.contractStatus === "expired" ? (
                <span className="badge maintenance" style={{ fontSize: "10px" }}>Đã hết hạn</span>
              ) : (
                <span className="badge" style={{ fontSize: "10px" }}>{stay.contractStatus || "Chưa kích hoạt"}</span>
              )}
            </div>
          </div>

          {contract && (
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: "4px 8px", fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}
                onClick={() => onOpenSignContract(contract)}
                title="Ký hợp đồng điện tử & Tải PDF"
              >
                <PenNib size={13} /> Ký ĐT
              </button>
              <button
                type="button"
                className="btn-ghost"
                style={{ padding: "4px 8px", fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}
                onClick={() => onOpenContract(contract)}
                title="Xem hợp đồng chi tiết"
              >
                <FileText size={13} /> Hợp đồng
              </button>
            </div>
          )}
        </div>

        <div style={{ display: "grid", gap: 8, fontSize: "var(--text-xs)" }}>
          <div className="portal-info-row">
            <span className="portal-info-label">Nhà trọ:</span>
            <strong className="portal-info-value">{stay.propertyName}</strong>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Phòng số:</span>
            <strong className="portal-info-value" style={{ color: "var(--color-primary)", fontSize: "var(--text-sm)" }}>Phòng {stay.roomNumber}</strong>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Địa chỉ:</span>
            <span className="portal-info-value">{stay.propertyAddress || "—"}</span>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Tiền phòng/tháng:</span>
            <strong className="portal-info-value" style={{ fontFamily: "var(--font-mono)" }}>{money.format(stay.monthlyRent)}</strong>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Tiền cọc giữ chỗ:</span>
            <strong className="portal-info-value" style={{ fontFamily: "var(--font-mono)" }}>{money.format(stay.deposit)}</strong>
          </div>
        </div>
      </div>

      {/* Profile & Temporary Residence Card */}
      <div className="card" style={{ padding: "18px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 36, height: 36, borderRadius: "var(--radius-md)", background: "rgba(16,185,129,0.1)", color: "var(--color-success)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <IdentificationCard size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: 0 }}>
                Hồ sơ tạm trú &amp; Xe
              </h2>
              {tenant?.citizenId && tenant?.idCardFrontUrl && tenant?.idCardBackUrl ? (
                <span className="badge ready" style={{ fontSize: "10px" }}>Đã nộp đủ hồ sơ CT01</span>
              ) : (
                <span className="badge maintenance" style={{ fontSize: "10px" }}>Cần bổ sung hồ sơ CT01</span>
              )}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: "4px 8px", fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}
              onClick={onOpenCt01}
              title="Xem & In tờ khai thay đổi thông tin cư trú CT01"
            >
              <FileText size={13} color="var(--color-primary)" /> Mẫu CT01
            </button>
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: "4px 8px", fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}
              onClick={onOpenProfile}
              title="Cập nhật hồ sơ & khai báo tạm trú"
            >
              <PencilSimple size={13} /> Sửa
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gap: 8, fontSize: "var(--text-xs)" }}>
          <div className="portal-info-row">
            <span className="portal-info-label">Họ và tên:</span>
            <strong className="portal-info-value">{tenant?.fullName}</strong>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Số điện thoại:</span>
            <strong className="portal-info-value">{tenant?.phone ? formatPhoneNumber(tenant.phone) : "Chưa cập nhật"}</strong>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Ngày sinh:</span>
            <span className="portal-info-value">{tenant?.birthDate ? formatDateVN(tenant.birthDate) : "Chưa cập nhật"}</span>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Số CCCD:</span>
            <strong className="portal-info-value">{tenant?.citizenId || "Chưa cập nhật"}</strong>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Biển số xe gửi:</span>
            <strong className="portal-info-value">{tenant?.vehicleNumber || "Chưa đăng ký"}</strong>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">Thường trú / Quê quán:</span>
            <span className="portal-info-value">{tenant?.hometown || "Chưa cập nhật"}</span>
          </div>
          <div className="portal-info-row">
            <span className="portal-info-label">LH khẩn cấp:</span>
            <span className="portal-info-value">
              {tenant?.emergencyContactName
                ? `${tenant.emergencyContactName} (${tenant.emergencyContactPhone ? formatPhoneNumber(tenant.emergencyContactPhone) : ""})`
                : "Chưa cập nhật"}
            </span>
          </div>
        </div>
      </div>

      {/* Landlord VietQR Bank Account info */}
      <div className="card" style={{ padding: "18px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: "var(--radius-md)", background: "rgba(245,158,11,0.1)", color: "#f59e0b", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Bank size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: 0 }}>
              Tài khoản nhận tiền chủ trọ
            </h2>
            <span className="text-muted" style={{ fontSize: "var(--text-xs)" }}>Chuyển khoản VietQR</span>
          </div>
        </div>

        {stay.bankCode && stay.bankAccount ? (
          <div style={{ display: "grid", gap: 8, fontSize: "var(--text-xs)" }}>
            <div className="portal-info-row">
              <span className="portal-info-label">Ngân hàng:</span>
              <strong className="portal-info-value">{formatBankDisplayName(stay.bankCode)}</strong>
            </div>
            <div className="portal-info-row">
              <span className="portal-info-label">Số tài khoản:</span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <strong style={{ fontFamily: "var(--font-mono)", fontSize: "var(--text-sm)" }}>{stay.bankAccount}</strong>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: "2px 6px" }}
                  onClick={() => onCopy(stay.bankAccount!, "stk")}
                  title="Sao chép STK"
                >
                  {copiedKey === "stk" ? <Check size={12} color="#16a34a" /> : <Copy size={12} />}
                </button>
              </div>
            </div>
            <div className="portal-info-row">
              <span className="portal-info-label">Chủ tài khoản:</span>
              <strong className="portal-info-value" style={{ textTransform: "uppercase" }}>{stay.accountHolder || "Chủ nhà"}</strong>
            </div>
          </div>
        ) : (
          <p className="text-muted" style={{ fontSize: "var(--text-xs)", margin: 0, lineHeight: 1.6 }}>
            Chủ nhà chưa cấu hình STK tự động cho nhà trọ này. Vui lòng liên hệ trực tiếp với chủ nhà để nhận thông tin chuyển khoản hoặc thanh toán tiền mặt.
          </p>
        )}
      </div>
    </div>
  );
}
