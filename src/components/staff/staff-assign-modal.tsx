"use client";

import type { FormEvent } from "react";
import { motion } from "motion/react";
import { X } from "@phosphor-icons/react";
import type { PropertyOption, StaffMember } from "./staff-types";

type StaffAssignModalProps = {
  staff: StaffMember;
  properties: PropertyOption[];
  addPropertyId: string;
  submitting: boolean;
  onPropertyIdChange: (id: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
};

export function StaffAssignModal({
  staff,
  properties,
  addPropertyId,
  submitting,
  onPropertyIdChange,
  onSubmit,
  onClose,
}: StaffAssignModalProps) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.45)",
          backdropFilter: "blur(4px)",
        }}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 420,
          backgroundColor: "var(--color-bg-panel, #ffffff)",
          borderRadius: 14,
          boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
          border: "1px solid var(--color-border)",
          zIndex: 1,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--color-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <h3 style={{ fontSize: "var(--text-base)", fontWeight: 700, margin: 0 }}>
            Phân công cơ sở mới
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-fg-3)" }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} style={{ padding: "20px" }}>
          <p className="text-muted text-sm" style={{ marginBottom: 14 }}>
            Giao thêm quyền quản lý nhà trọ cho nhân viên{" "}
            <strong>{staff.fullName || staff.email}</strong>:
          </p>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label htmlFor="assign-prop" style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>
              Chọn nhà trọ phân công *
            </label>
            <select
              id="assign-prop"
              className="form-control"
              value={addPropertyId}
              onChange={(e) => onPropertyIdChange(e.target.value)}
              required
            >
              <option value="">-- Chọn nhà trọ --</option>
              {properties
                .filter((p) => !staff.assignments.some((a) => a.propertyId === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
              Hủy
            </button>
            <button type="submit" className="btn-primary" disabled={submitting || !addPropertyId}>
              {submitting ? "Đang lưu..." : "Phân công"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
