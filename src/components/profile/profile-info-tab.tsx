"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle, Door, FloppyDisk, WarningCircle } from "@phosphor-icons/react";
import type { ProfileData } from "../../modules/profile/profile.service";

type ProfileInfoTabProps = {
  profile: ProfileData | null;
  fullName: string;
  phone: string;
  savingInfo: boolean;
  infoSuccess: boolean;
  infoError: string | null;
  onFullNameChange: (val: string) => void;
  onPhoneChange: (val: string) => void;
  onSubmit: (e: FormEvent) => void;
};

export function ProfileInfoTab({
  profile,
  fullName,
  phone,
  savingInfo,
  infoSuccess,
  infoError,
  onFullNameChange,
  onPhoneChange,
  onSubmit,
}: ProfileInfoTabProps) {
  return (
    <div style={{ display: "grid", gap: "var(--space-3)" }}>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Thông tin định danh</div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
              Thông tin này xuất hiện trên hợp đồng thuê phòng và các hóa đơn dịch vụ.
            </div>
          </div>
        </div>

        <div className="card-body">
          <AnimatePresence>
            {infoSuccess && (
              <motion.div
                className="alert-success"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}
              >
                <CheckCircle size={16} weight="fill" />
                <span>Hồ sơ đã được cập nhật thành công.</span>
              </motion.div>
            )}
            {infoError && (
              <motion.div
                className="alert-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}
              >
                <WarningCircle size={16} weight="fill" />
                <span>{infoError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={onSubmit} style={{ display: "grid", gap: 18, maxWidth: 560 }}>
            <div>
              <label htmlFor="infoEmail" style={{ display: "block", fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", marginBottom: 6 }}>
                Địa chỉ Email
              </label>
              <input
                id="infoEmail"
                type="email"
                className="form-control"
                value={profile?.email || ""}
                disabled
                style={{
                  background: "var(--color-surface-2)",
                  color: "var(--color-fg-3)",
                  cursor: "not-allowed",
                }}
              />
              <div style={{ fontSize: 11.5, color: "var(--color-fg-3)", marginTop: 4 }}>
                Email định danh chính của tài khoản, không thể thay đổi.
              </div>
            </div>

            <div>
              <label htmlFor="infoName" style={{ display: "block", fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", marginBottom: 6 }}>
                Họ và tên
              </label>
              <input
                id="infoName"
                type="text"
                className="form-control"
                placeholder="Nhập họ và tên đầy đủ..."
                value={fullName}
                onChange={(e) => onFullNameChange(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="infoPhone" style={{ display: "block", fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-fg-2)", marginBottom: 6 }}>
                Số điện thoại liên lạc
              </label>
              <input
                id="infoPhone"
                type="tel"
                className="form-control"
                placeholder="Ví dụ: 0912.345.678"
                value={phone}
                onChange={(e) => onPhoneChange(e.target.value)}
              />
              <div style={{ fontSize: 11.5, color: "var(--color-fg-3)", marginTop: 4 }}>
                {profile?.role === "tenant"
                  ? "Chủ trọ sẽ dùng số điện thoại này để tra cứu và gán hợp đồng phòng trọ vào tài khoản."
                  : "Số điện thoại hiển thị trên thông tin liên hệ của ban quản lý."}
              </div>
            </div>

            <div style={{ paddingTop: 4 }}>
              <button type="submit" className="btn-primary" disabled={savingInfo} style={{ minWidth: 120 }}>
                <FloppyDisk size={16} />
                <span>{savingInfo ? "Đang lưu..." : "Lưu thay đổi"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {profile?.role === "tenant" ? (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Thông tin lưu trú hiện tại</div>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
                Chi tiết hợp đồng phòng trọ đang liên kết với tài khoản này.
              </div>
            </div>
            {profile.tenantInfo?.contractStatus && (
              <span className="badge ready" style={{ fontSize: 11 }}>
                Hợp đồng hiệu lực
              </span>
            )}
          </div>

          <div className="card-body">
            {profile.tenantInfo?.propertyName ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
                <div style={{ padding: 14, background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)" }}>
                  <div style={{ fontSize: 11, color: "var(--color-fg-3)", textTransform: "uppercase", fontWeight: 600 }}>Tòa nhà / Nhà trọ</div>
                  <div style={{ fontSize: "var(--text-base)", fontWeight: 700, marginTop: 4, color: "var(--color-fg)" }}>
                    {profile.tenantInfo.propertyName}
                  </div>
                </div>

                <div style={{ padding: 14, background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)" }}>
                  <div style={{ fontSize: 11, color: "var(--color-fg-3)", textTransform: "uppercase", fontWeight: 600 }}>Số phòng thuê</div>
                  <div style={{ fontSize: "var(--text-base)", fontWeight: 700, marginTop: 4, color: "var(--color-primary)" }}>
                    Phòng {profile.tenantInfo.roomNumber}
                  </div>
                </div>

                <div style={{ padding: 14, background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)" }}>
                  <div style={{ fontSize: 11, color: "var(--color-fg-3)", textTransform: "uppercase", fontWeight: 600 }}>Đại diện chủ nhà</div>
                  <div style={{ fontSize: "var(--text-base)", fontWeight: 700, marginTop: 4, color: "var(--color-fg)" }}>
                    {profile.tenantInfo.landlordName || "Ban quản lý"}
                  </div>
                </div>

                <div style={{ padding: 14, background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--color-fg-3)", textTransform: "uppercase", fontWeight: 600 }}>Cổng thanh toán</div>
                    <div style={{ fontSize: 12, fontWeight: 600, marginTop: 4, color: "var(--color-success)" }}>
                      Sẵn sàng quét VietQR
                    </div>
                  </div>
                  <Link href="/" className="btn-secondary" style={{ fontSize: 11, padding: "4px 10px" }}>
                    Xem hóa đơn
                  </Link>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <Door size={36} style={{ color: "var(--color-fg-3)", opacity: 0.6, margin: "0 auto 8px" }} />
                <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, marginBottom: 4 }}>Chưa gắn kết với phòng trọ nào</div>
                <p className="text-muted" style={{ fontSize: 12, maxWidth: 420, margin: "0 auto" }}>
                  Vui lòng cập nhật chính xác Số điện thoại và gửi cho Chủ nhà để được thêm vào hợp đồng thuê phòng.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Phạm vi quản lý</div>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", marginTop: 2 }}>
                Tổng quan quy mô các tòa nhà và số lượng phòng bạn đang phụ trách.
              </div>
            </div>
          </div>

          <div className="card-body">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 16 }}>
              <div style={{ padding: 16, background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)" }}>
                <div style={{ fontSize: 11.5, color: "var(--color-fg-3)", textTransform: "uppercase", fontWeight: 600 }}>Nhà trọ quản lý</div>
                <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "var(--font-display)", color: "var(--color-fg)", margin: "4px 0 2px" }}>
                  {profile?.staffInfo?.propertiesCount ?? 0}
                </div>
                <div style={{ fontSize: 11, color: "var(--color-fg-3)" }}>Cơ sở hoạt động</div>
              </div>

              <div style={{ padding: 16, background: "var(--color-surface-2)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)" }}>
                <div style={{ fontSize: 11.5, color: "var(--color-fg-3)", textTransform: "uppercase", fontWeight: 600 }}>Tổng số phòng</div>
                <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "var(--font-display)", color: "var(--color-success)", margin: "4px 0 2px" }}>
                  {profile?.staffInfo?.roomsCount ?? 0}
                </div>
                <div style={{ fontSize: 11, color: "var(--color-fg-3)" }}>Căn phòng cho thuê</div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/properties" className="btn-secondary" style={{ fontSize: "var(--text-xs)" }}>
                Quản lý danh sách nhà trọ
              </Link>
              <Link href="/invoices" className="btn-secondary" style={{ fontSize: "var(--text-xs)" }}>
                Lập hóa đơn tiền phòng
              </Link>
              <Link href="/meters" className="btn-secondary" style={{ fontSize: "var(--text-xs)" }}>
                Ghi chỉ số điện nước
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
