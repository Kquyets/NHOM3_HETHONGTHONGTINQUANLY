"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Buildings, FileText, Printer, X } from "@phosphor-icons/react";
import type { ContractRow } from "../../modules/contracts/contract.service";
import { RentalContractTemplate } from "./rental-contract-template";
import { ServiceContractTemplate } from "./service-contract-template";

export type PrintableContractModalProps = {
  contract: ContractRow | null;
  initialTemplate?: "rental" | "service";
  onClose: () => void;
};

export function PrintableContractModal({
  contract,
  initialTemplate = "rental",
  onClose,
}: PrintableContractModalProps) {
  const [template, setTemplate] = useState<"rental" | "service">(
    contract ? initialTemplate : "service",
  );

  useEffect(() => {
    if (!contract && initialTemplate !== "service") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [contract, initialTemplate, onClose]);

  if (!contract && initialTemplate !== "service") {
    return null;
  }

  const formatDateVN = (dStr: string | null) => {
    if (!dStr) return "—";
    const d = new Date(dStr);
    return `ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
  };

  const contractCode = contract ? contract.id.slice(0, 8).toUpperCase() : "HDDV-HMANAGERS";

  return (
    <AnimatePresence>
      <div
        className="printable-modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Xem hợp đồng in ấn"
        onClick={onClose}
      >
        <style
          dangerouslySetInnerHTML={{
            __html: `
          .printable-modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.78);
            backdrop-filter: blur(5px);
            z-index: 9999;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 20px;
            overflow-y: auto;
          }
          .printable-contract-sheet {
            background: #ffffff;
            color: #111827;
            width: 100%;
            max-width: 820px;
            border-radius: 8px;
            box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5);
            padding: 44px 50px;
            font-family: "Times New Roman", Times, serif;
            line-height: 1.6;
            font-size: 15px;
            position: relative;
          }
          .contract-title {
            text-align: center;
            font-size: 20px;
            font-weight: bold;
            margin: 18px 0 6px;
            text-transform: uppercase;
          }
          .contract-subtitle {
            text-align: center;
            font-size: 13px;
            font-style: italic;
            color: #4b5563;
            margin-bottom: 22px;
          }
          .contract-section { margin-bottom: 18px; }
          .contract-section-title { font-weight: bold; font-size: 15.5px; margin-bottom: 6px; text-transform: uppercase; }
          .contract-row { display: flex; margin-bottom: 4px; }
          .contract-label { min-width: 140px; font-weight: 600; }
          .contract-signature-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            text-align: center;
            margin-top: 36px;
            page-break-inside: avoid;
          }
          .contract-signature-title { font-weight: bold; text-transform: uppercase; font-size: 14px; }
          .contract-signature-sub { font-size: 12px; font-style: italic; color: #4b5563; margin-bottom: 70px; }
          .print-avoid-break { break-inside: avoid; page-break-inside: avoid; }
          @media print {
            body * { visibility: hidden; }
            .printable-modal-overlay {
              position: absolute; left: 0; top: 0; width: 100%; padding: 0; background: none; overflow: visible;
            }
            .printable-contract-sheet, .printable-contract-sheet * { visibility: visible; }
            .printable-contract-sheet {
              box-shadow: none; border-radius: 0; width: 100%; max-width: 100%; padding: 20mm; font-size: 13.5pt; line-height: 1.5;
            }
            .contract-modal-actions { display: none !important; }
          }
        `,
          }}
        />

        <div
          className="contract-modal-actions"
          onClick={(e) => e.stopPropagation()}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            maxWidth: 820,
            marginBottom: 14,
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "inline-flex", background: "rgba(255, 255, 255, 0.15)", borderRadius: 8, padding: 3 }}>
            {contract && (
              <button
                type="button"
                onClick={() => setTemplate("rental")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  border: "none",
                  backgroundColor: template === "rental" ? "var(--color-primary, #2563eb)" : "transparent",
                  color: "#ffffff",
                  cursor: "pointer",
                }}
              >
                <FileText size={15} />
                <span>HĐ Thuê phòng trọ</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setTemplate("service")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 14px",
                borderRadius: 6,
                fontSize: 12.5,
                fontWeight: 600,
                border: "none",
                backgroundColor: template === "service" ? "var(--color-primary, #2563eb)" : "transparent",
                color: "#ffffff",
                cursor: "pointer",
              }}
            >
              <Buildings size={15} />
              <span>HĐ Dịch vụ phần mềm HManagers (quanlytro.me)</span>
            </button>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                background: "var(--color-primary, #2563eb)",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <Printer size={16} weight="bold" /> In hợp đồng (A4)
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "rgba(255, 255, 255, 0.15)",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <X size={16} /> Đóng
            </button>
          </div>
        </div>

        <motion.div
          className="printable-contract-sheet"
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
        >
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ fontWeight: "bold", fontSize: 14, textTransform: "uppercase" }}>
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </div>
            <div style={{ fontSize: 13, fontWeight: "bold", textDecoration: "underline", margin: "2px 0 16px" }}>
              Độc lập - Tự do - Hạnh phúc
            </div>
            <div style={{ fontSize: 12, fontStyle: "italic", textAlign: "right" }}>
              Hà Nội, {formatDateVN(contract?.startDate || new Date().toISOString())}
            </div>
          </div>

          {template === "rental" && contract ? (
            <RentalContractTemplate contract={contract} contractCode={contractCode} />
          ) : (
            <ServiceContractTemplate contract={contract} contractCode={contractCode} />
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
