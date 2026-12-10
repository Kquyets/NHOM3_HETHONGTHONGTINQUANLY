"use client";

import type { ElementType } from "react";
import { CheckFat } from "@phosphor-icons/react";
import type { ProfileData } from "../../modules/profile/profile.service";

const PRIVILEGES: Record<"owner" | "manager" | "tenant", string[]> = {
  owner: [
    "Thiết lập tòa nhà, phòng trọ và cấu hình tài khoản ngân hàng VietQR Napas",
    "Ký hợp đồng thuê phòng và xếp phòng cho khách cư dân",
    "Ghi chỉ số Điện & Nước, tự động tính toán lũy kế tiêu thụ",
    "Phát hành hóa đơn, in phiếu thu A4 và theo dõi thanh toán",
    "Xem báo cáo tổng quan dòng tiền và tỷ lệ lấp đầy phòng",
    "Tiếp nhận và điều phối giải quyết các sự cố thiết bị phòng trọ",
  ],
  manager: [
    "Tạo hợp đồng thuê phòng và bàn giao phòng trọ cho khách",
    "Nhập chỉ số công tơ Điện & Nước hàng tháng",
    "Lập hóa đơn tiền trọ và ghi nhận khoản thu nộp",
    "Cập nhật trạng thái sửa chữa, tiếp nhận sự cố kỹ thuật phòng trọ",
  ],
  tenant: [
    "Xem chi tiết hợp đồng thuê, thông tin phòng và người đại diện chủ nhà",
    "Xem chi tiết phiếu thu tiền phòng, giá điện nước và hạn đóng",
    "Quét mã VietQR thanh toán nhanh qua ứng dụng ngân hàng",
    "Gửi yêu cầu báo hỏng hóc, sự cố thiết bị điện nước phòng trọ",
    "Nhận thông báo cập nhật tình hình xử lý sửa chữa thiết bị",
  ],
};

type ProfilePermissionsTabProps = {
  role: ProfileData["role"];
  roleText: string;
  roleBadgeStyle: { bg: string; text: string; border: string };
  RoleBadgeIcon: ElementType;
};

export function ProfilePermissionsTab({
  role,
  roleText,
  roleBadgeStyle,
  RoleBadgeIcon,
}: ProfilePermissionsTabProps) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Quyền hạn &amp; Phạm vi truy cập</div>
          <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
            Chi tiết các đặc quyền hệ thống gắn với vai trò tài khoản hiện tại của bạn.
          </div>
        </div>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 12,
            fontWeight: 600,
            padding: "3px 10px",
            borderRadius: "var(--radius-full)",
            background: roleBadgeStyle.bg,
            color: roleBadgeStyle.text,
            border: `1px solid ${roleBadgeStyle.border}`,
          }}
        >
          <RoleBadgeIcon size={14} weight="bold" />
          {roleText}
        </span>
      </div>

      <div className="card-body">
        <div style={{ marginBottom: 16, fontSize: "var(--text-sm)", color: "var(--color-fg-2)" }}>
          {role === "owner" && (
            <p style={{ margin: 0, lineHeight: 1.6 }}>
              Với vai trò <strong>Chủ nhà (Owner)</strong>, bạn nắm quyền sở hữu và quản trị cao nhất trên hệ thống, bao gồm cấu hình tài khoản nhận tiền VietQR, phân quyền quản lý, và toàn quyền quản lý tài chính dòng tiền.
            </p>
          )}
          {role === "manager" && (
            <p style={{ margin: 0, lineHeight: 1.6 }}>
              Với vai trò <strong>Quản lý (Manager)</strong>, bạn được ủy quyền phụ trách vận hành tòa nhà, xếp phòng, ghi nhận chỉ số điện nước, lập hóa đơn và điều phối khắc phục sự cố thiết bị.
            </p>
          )}
          {role === "tenant" && (
            <p style={{ margin: 0, lineHeight: 1.6 }}>
              Với vai trò <strong>Khách cư dân (Tenant)</strong>, bạn có quyền truy cập Cổng Khách Thuê để xem hóa đơn tiền phòng chi tiết, quét mã VietQR Napas, và gửi yêu cầu sửa chữa hỏng hóc thiết bị trực tiếp cho chủ nhà.
            </p>
          )}
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--color-fg-3)", marginBottom: 2 }}>
            Danh mục chức năng khả dụng
          </div>
          {PRIVILEGES[role].map((item) => (
            <div key={item} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "var(--text-sm)" }}>
              <CheckFat size={16} weight="fill" style={{ color: "var(--color-success)" }} />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
