"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Buildings,
  CheckCircle,
  EnvelopeSimple,
  MagnifyingGlass,
  Phone,
  Plus,
  UserPlus,
  Users,
  X,
} from "@phosphor-icons/react";
import { AppHeader } from "../../components/layout/app-header";
import { StaffAddModal } from "../../components/staff/staff-add-modal";
import { StaffAssignModal } from "../../components/staff/staff-assign-modal";
import type {
  CreatedAccountInfo,
  PropertyOption,
  StaffMember,
} from "../../components/staff/staff-types";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import { formatPhoneNumber } from "../../utils/format";

export default function StaffPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();

  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState<"create" | "assign">("create");
  const [staffFullName, setStaffFullName] = useState("");
  const [staffPhone, setStaffPhone] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("12345678");
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [createdAccountInfo, setCreatedAccountInfo] = useState<CreatedAccountInfo | null>(null);

  const [assigningStaff, setAssigningStaff] = useState<StaffMember | null>(null);
  const [addPropertyId, setAddPropertyId] = useState("");
  const [revokingTarget, setRevokingTarget] = useState<{
    propertyId: string;
    memberId: string;
    propName: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [staffRes, propRes] = await Promise.all([
        apiClient<{ staff: StaffMember[] }>("/api/staff"),
        apiClient<{ properties: PropertyOption[] }>("/api/properties"),
      ]);
      setStaffList(staffRes.staff || []);
      setProperties(propRes.properties || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể tải danh sách nhân viên");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "owner") {
      router.replace("/");
      return;
    }
    void loadData();
  }, [user, authLoading, router, loadData]);

  const handleAddStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedPropertyIds.length === 0) {
      setError("Vui lòng chọn ít nhất một nhà trọ phân công quản lý.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      if (addMode === "create") {
        if (!staffPhone.trim()) {
          setError("Vui lòng nhập Số điện thoại nhân viên (dùng làm tài khoản đăng nhập).");
          return;
        }
        const res = await apiClient<{
          user: { id: string; fullName: string | null; phone: string | null; email: string };
          initialPassword?: string;
          assignments: Array<{ propertyId: string; propertyName: string }>;
          isNewUser: boolean;
        }>("/api/staff", {
          method: "POST",
          body: JSON.stringify({
            mode: "create",
            fullName: staffFullName.trim() || undefined,
            phone: staffPhone.trim(),
            email: staffEmail.trim() || undefined,
            password: staffPassword.trim() || "12345678",
            propertyIds: selectedPropertyIds,
          }),
        });

        setCreatedAccountInfo({
          fullName: res.user.fullName || "Quản lý",
          phone: res.user.phone || staffPhone.trim(),
          password: res.initialPassword,
          properties: res.assignments.map((a) => a.propertyName),
          isNewUser: res.isNewUser,
        });
        setSuccessMsg(
          res.isNewUser
            ? `Đã tạo tài khoản Quản lý cho ${res.user.fullName || res.user.phone} thành công!`
            : `Đã phân quyền quản lý cho ${res.user.fullName || res.user.phone}!`,
        );
      } else {
        if (!emailOrPhone.trim()) {
          setError("Vui lòng nhập Số điện thoại hoặc Gmail của nhân viên.");
          return;
        }
        await apiClient("/api/staff", {
          method: "POST",
          body: JSON.stringify({ emailOrPhone: emailOrPhone.trim(), propertyIds: selectedPropertyIds }),
        });
        setSuccessMsg("Đã phân quyền nhân viên thành công!");
        setShowAddModal(false);
      }

      setStaffFullName("");
      setStaffPhone("");
      setStaffEmail("");
      setStaffPassword("12345678");
      setEmailOrPhone("");
      setSelectedPropertyIds([]);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi khi phân quyền nhân viên.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddAssignment = async (e: FormEvent) => {
    e.preventDefault();
    if (!assigningStaff || !addPropertyId) return;

    try {
      setSubmitting(true);
      setError(null);
      await apiClient("/api/staff", {
        method: "POST",
        body: JSON.stringify({ emailOrPhone: assigningStaff.email, propertyIds: [addPropertyId] }),
      });
      setSuccessMsg(`Đã phân công cơ sở cho ${assigningStaff.fullName || assigningStaff.email}!`);
      setAssigningStaff(null);
      setAddPropertyId("");
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi khi phân công cơ sở.");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmRemoveAssignment = async () => {
    if (!revokingTarget) return;
    try {
      setError(null);
      await apiClient(
        `/api/staff?propertyId=${encodeURIComponent(revokingTarget.propertyId)}&memberId=${encodeURIComponent(revokingTarget.memberId)}`,
        { method: "DELETE" },
      );
      setSuccessMsg(`Đã thu hồi quyền quản lý tại "${revokingTarget.propName}".`);
      setRevokingTarget(null);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi khi thu hồi quyền.");
    }
  };

  const filteredStaff = staffList.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      Boolean(s.fullName?.toLowerCase().includes(q)) ||
      s.email.toLowerCase().includes(q) ||
      Boolean(s.phone?.toLowerCase().includes(q)) ||
      s.assignments.some((a) => a.propertyName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="main-container">
        <motion.div
          className="page-title-row"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div>
            <h1 className="page-title">Quản lý Nhân viên</h1>
            <p className="page-desc">
              Phân quyền ban quản lý, giao phụ trách các cơ sở nhà trọ và giám sát nhân sự vận hành.
            </p>
          </div>

          <motion.button
            type="button"
            className="btn-primary"
            onClick={() => {
              setShowAddModal(true);
              setError(null);
              setSuccessMsg(null);
            }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            <UserPlus size={16} weight="bold" />
            <span>Thêm nhân viên</span>
          </motion.button>
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div
              className="alert-error"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              style={{ marginBottom: "var(--space-3)" }}
            >
              {error}
            </motion.div>
          )}
          {successMsg && (
            <motion.div
              style={{
                padding: "10px 16px",
                borderRadius: "var(--radius-md, 8px)",
                backgroundColor: "rgba(16, 185, 129, 0.1)",
                color: "#059669",
                border: "1px solid rgba(16, 185, 129, 0.2)",
                fontSize: "var(--text-sm)",
                fontWeight: 500,
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: "var(--space-3)",
              }}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <CheckCircle size={18} weight="fill" />
              <span>{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            backgroundColor: "var(--color-bg-panel, #ffffff)",
            padding: "12px 18px",
            borderRadius: "var(--radius-lg, 12px)",
            border: "1px solid var(--color-border)",
            marginBottom: "var(--space-4)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span className="badge ready" style={{ fontSize: "12px", padding: "4px 10px" }}>
              Tổng nhân viên: <strong>{staffList.length}</strong>
            </span>
            <span className="badge neutral" style={{ fontSize: "12px", padding: "4px 10px" }}>
              Tổng lượt phân công:{" "}
              <strong>{staffList.reduce((acc, s) => acc + s.assignments.length, 0)}</strong>
            </span>
          </div>

          <div style={{ position: "relative", minWidth: 260 }}>
            <span
              style={{
                position: "absolute",
                left: 10,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--color-fg-3)",
                display: "flex",
                pointerEvents: "none",
              }}
            >
              <MagnifyingGlass size={15} />
            </span>
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: 32, fontSize: "var(--text-sm)" }}
              placeholder="Tìm theo tên, email, sđt, cơ sở..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="card skeleton" style={{ height: 180, borderRadius: 12 }} />
            ))}
          </div>
        ) : filteredStaff.length === 0 ? (
          <div
            className="card"
            style={{
              padding: "40px 20px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                backgroundColor: "rgba(59, 130, 246, 0.1)",
                color: "var(--color-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Users size={28} />
            </div>
            <h3 style={{ fontSize: "var(--text-base)", fontWeight: 600, margin: 0 }}>
              {searchQuery ? "Không tìm thấy nhân viên phù hợp" : "Chưa có nhân viên nào trong ban quản lý"}
            </h3>
            <p className="text-muted text-sm" style={{ maxWidth: 440, margin: 0 }}>
              {searchQuery
                ? "Hãy thử tìm kiếm với từ khóa khác như email, số điện thoại hoặc tên nhà trọ."
                : "Thêm nhân viên hoặc quản lý viên bằng email/SĐT để chia sẻ công việc ghi điện nước, lập hóa đơn và quản lý cơ sở."}
            </p>
            {!searchQuery && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setShowAddModal(true)}
                style={{ marginTop: 8 }}
              >
                <Plus size={14} weight="bold" />
                <span>Thêm nhân viên ngay</span>
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
            {filteredStaff.map((staff) => {
              const assignedPropIds = new Set(staff.assignments.map((a) => a.propertyId));
              const availableProperties = properties.filter((p) => !assignedPropIds.has(p.id));

              return (
                <motion.div
                  key={staff.userId}
                  className="card"
                  style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "16px 18px" }}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.15 }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: "50%",
                          backgroundColor: "rgba(37, 99, 235, 0.12)",
                          color: "var(--color-primary, #2563eb)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          fontSize: 16,
                          flexShrink: 0,
                        }}
                      >
                        {staff.fullName ? staff.fullName.charAt(0).toUpperCase() : staff.email.charAt(0).toUpperCase()}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700, fontSize: "var(--text-base)" }}>
                            {staff.fullName || "Chưa đặt tên"}
                          </span>
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              backgroundColor: "rgba(59, 130, 246, 0.12)",
                              color: "var(--color-primary)",
                              padding: "2px 6px",
                              borderRadius: 4,
                            }}
                          >
                            Quản lý viên
                          </span>
                        </div>

                        <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 5, marginTop: 4 }}>
                          <EnvelopeSimple size={13} />
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {staff.email}
                          </span>
                        </div>

                        {staff.phone && (
                          <div style={{ fontSize: "var(--text-xs)", color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 5, marginTop: 2 }}>
                            <Phone size={13} />
                            <span>{formatPhoneNumber(staff.phone)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ marginTop: 12, borderTop: "1px dashed var(--color-border)", paddingTop: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--color-fg-3)", textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 4 }}>
                        <Buildings size={13} />
                        <span>Cơ sở phụ trách ({staff.assignments.length}):</span>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {staff.assignments.map((a) => (
                          <span
                            key={a.memberId}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "4px 8px",
                              borderRadius: 6,
                              backgroundColor: "var(--color-bg-subtle, rgba(0,0,0,0.03))",
                              border: "1px solid var(--color-border)",
                              fontSize: "var(--text-xs)",
                              fontWeight: 500,
                            }}
                          >
                            <span>{a.propertyName}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setRevokingTarget({
                                  propertyId: a.propertyId,
                                  memberId: a.memberId,
                                  propName: a.propertyName,
                                })
                              }
                              title="Thu hồi quyền quản lý tại cơ sở này"
                              style={{
                                background: "none",
                                border: "none",
                                padding: 0,
                                cursor: "pointer",
                                color: "var(--color-danger, #ef4444)",
                                display: "flex",
                                alignItems: "center",
                              }}
                            >
                              <X size={12} weight="bold" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: 14, paddingTop: 10, borderTop: "1px solid var(--color-border-soft, rgba(0,0,0,0.06))", display: "flex", justifyContent: "flex-end" }}>
                    {availableProperties.length > 0 ? (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "4px 10px", fontSize: "var(--text-xs)", gap: 4 }}
                        onClick={() => {
                          setAssigningStaff(staff);
                          setAddPropertyId(availableProperties[0]?.id || "");
                        }}
                      >
                        <Plus size={12} weight="bold" />
                        <span>Phân công thêm cơ sở</span>
                      </button>
                    ) : (
                      <span style={{ fontSize: 11, color: "var(--color-fg-3)", fontStyle: "italic" }}>
                        Đã quản lý tất cả cơ sở
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <AnimatePresence>
          {showAddModal && (
            <StaffAddModal
              properties={properties}
              addMode={addMode}
              staffFullName={staffFullName}
              staffPhone={staffPhone}
              staffEmail={staffEmail}
              staffPassword={staffPassword}
              emailOrPhone={emailOrPhone}
              selectedPropertyIds={selectedPropertyIds}
              submitting={submitting}
              createdAccountInfo={createdAccountInfo}
              onModeChange={setAddMode}
              onFullNameChange={setStaffFullName}
              onPhoneChange={setStaffPhone}
              onEmailChange={setStaffEmail}
              onPasswordChange={setStaffPassword}
              onEmailOrPhoneChange={setEmailOrPhone}
              onSelectedPropertiesChange={setSelectedPropertyIds}
              onSubmit={handleAddStaff}
              onClose={() => {
                setShowAddModal(false);
                setCreatedAccountInfo(null);
              }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {assigningStaff && (
            <StaffAssignModal
              staff={assigningStaff}
              properties={properties}
              addPropertyId={addPropertyId}
              submitting={submitting}
              onPropertyIdChange={setAddPropertyId}
              onSubmit={handleAddAssignment}
              onClose={() => setAssigningStaff(null)}
            />
          )}
        </AnimatePresence>

        <ConfirmDialog
          open={Boolean(revokingTarget)}
          title="Thu hồi quyền quản lý"
          message={`Bạn có chắc chắn muốn thu hồi quyền quản lý nhà trọ "${revokingTarget?.propName ?? ""}" của nhân viên này?`}
          confirmLabel="Thu hồi quyền"
          variant="danger"
          onConfirm={() => void confirmRemoveAssignment()}
          onCancel={() => setRevokingTarget(null)}
        />
      </main>
    </div>
  );
}
