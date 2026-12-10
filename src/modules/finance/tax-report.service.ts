import { and, eq, inArray } from "drizzle-orm";
import { AppError } from "../../errors/app-error";
import { getDatabase } from "../../lib/database/client";
import {
  contracts,
  invoices,
  payments,
  properties,
  rooms,
  taxConfigs,
} from "../../lib/database/schema";
import { listProperties } from "../properties/property.service";

export type TaxConfigDto = {
  ownerId: string;
  taxYear: number;
  annualThresholdVnd: number;
  vatRatePercent: number;
  pitRatePercent: number;
  warningRatioPercent: number;
  declarationFormCode: string;
  policyNote: string | null;
};

export type UpsertTaxConfigInput = {
  taxYear: number;
  annualThresholdVnd?: number;
  vatRatePercent?: number;
  pitRatePercent?: number;
  warningRatioPercent?: number;
  declarationFormCode?: string;
  policyNote?: string | null;
};

export type TaxPropertyBreakdown = {
  propertyId: string;
  propertyName: string;
  invoiceCount: number;
  paymentCount: number;
  collectedRevenueVnd: number;
};

export type TaxQuarterBreakdown = {
  quarter: 1 | 2 | 3 | 4;
  label: string;
  paymentCount: number;
  collectedRevenueVnd: number;
  vatAmountVnd: number;
  pitAmountVnd: number;
};

export type TaxInvoiceReconciliationRow = {
  paymentId: string;
  invoiceId: string;
  propertyName: string;
  roomNumber: string;
  billingPeriodStart: string;
  paidAt: string;
  invoiceTotalVnd: number;
  paidAmountVnd: number;
  method: string;
};

export type RentalTaxReportDto = {
  taxYear: number;
  quarter: 1 | 2 | 3 | 4 | null;
  config: TaxConfigDto;
  annualCollectedRevenueVnd: number;
  periodCollectedRevenueVnd: number;
  matchedInvoiceCount: number;
  matchedPaymentCount: number;
  thresholdProgressPercent: number;
  nearThresholdWarning: boolean;
  exceedsThreshold: boolean;
  warningMessage: string | null;
  taxableRevenueVnd: number;
  vatAmountVnd: number;
  pitAmountVnd: number;
  totalTaxPayableVnd: number;
  byProperty: TaxPropertyBreakdown[];
  byQuarter: TaxQuarterBreakdown[];
  reconciliationRows: TaxInvoiceReconciliationRow[];
};

const DEFAULT_THRESHOLD_VND = 500_000_000;

function mapConfigRow(ownerId: string, taxYear: number, row?: typeof taxConfigs.$inferSelect): TaxConfigDto {
  if (!row) {
    return {
      ownerId,
      taxYear,
      annualThresholdVnd: DEFAULT_THRESHOLD_VND,
      vatRatePercent: 5,
      pitRatePercent: 5,
      warningRatioPercent: 85,
      declarationFormCode: "01/BĐS",
      policyNote: "Nghị định 68/2026/NĐ-CP & Thông tư 18/2026/TT-BTC (ngưỡng tham chiếu cấu hình được)",
    };
  }
  return {
    ownerId: row.ownerId,
    taxYear: row.taxYear,
    annualThresholdVnd: row.annualThresholdVnd,
    vatRatePercent: Number(row.vatRatePercent),
    pitRatePercent: Number(row.pitRatePercent),
    warningRatioPercent: row.warningRatioPercent,
    declarationFormCode: row.declarationFormCode,
    policyNote: row.policyNote,
  };
}

export async function getTaxConfig(ownerId: string, taxYear: number): Promise<TaxConfigDto> {
  const db = getDatabase();
  const [row] = await db
    .select()
    .from(taxConfigs)
    .where(and(eq(taxConfigs.ownerId, ownerId), eq(taxConfigs.taxYear, taxYear)))
    .limit(1);

  return mapConfigRow(ownerId, taxYear, row);
}

export async function upsertTaxConfig(
  userId: string,
  role: string,
  input: UpsertTaxConfigInput,
): Promise<TaxConfigDto> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới có quyền cấu hình thuế.", []);
  }

  const taxYear = Number(input.taxYear);
  if (!Number.isInteger(taxYear) || taxYear < 2020 || taxYear > 2050) {
    throw new AppError("VALIDATION_ERROR", "Năm tính thuế không hợp lệ.", [
      { field: "taxYear", message: "Năm tính thuế phải từ 2020 đến 2050." },
    ]);
  }

  const current = await getTaxConfig(userId, taxYear);
  const nextThreshold =
    input.annualThresholdVnd !== undefined ? Math.round(Number(input.annualThresholdVnd)) : current.annualThresholdVnd;
  const nextVat =
    input.vatRatePercent !== undefined ? Number(input.vatRatePercent) : current.vatRatePercent;
  const nextPit =
    input.pitRatePercent !== undefined ? Number(input.pitRatePercent) : current.pitRatePercent;
  const nextWarn =
    input.warningRatioPercent !== undefined
      ? Math.round(Number(input.warningRatioPercent))
      : current.warningRatioPercent;

  if (nextThreshold < 0 || !Number.isFinite(nextThreshold)) {
    throw new AppError("VALIDATION_ERROR", "Ngưỡng doanh thu không hợp lệ.", [
      { field: "annualThresholdVnd", message: "Ngưỡng doanh thu phải >= 0 VNĐ." },
    ]);
  }
  if (nextVat < 0 || nextVat > 100 || nextPit < 0 || nextPit > 100) {
    throw new AppError("VALIDATION_ERROR", "Thuế suất GTGT/TNCN phải nằm trong 0% - 100%.", []);
  }
  if (nextWarn < 1 || nextWarn > 100) {
    throw new AppError("VALIDATION_ERROR", "Tỷ lệ cảnh báo phải từ 1% đến 100%.", []);
  }

  const db = getDatabase();
  const [saved] = await db
    .insert(taxConfigs)
    .values({
      ownerId: userId,
      taxYear,
      annualThresholdVnd: nextThreshold,
      vatRatePercent: nextVat.toFixed(2),
      pitRatePercent: nextPit.toFixed(2),
      warningRatioPercent: nextWarn,
      declarationFormCode: (input.declarationFormCode ?? current.declarationFormCode).trim() || "01/BĐS",
      policyNote: input.policyNote !== undefined ? input.policyNote : current.policyNote,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [taxConfigs.ownerId, taxConfigs.taxYear],
      set: {
        annualThresholdVnd: nextThreshold,
        vatRatePercent: nextVat.toFixed(2),
        pitRatePercent: nextPit.toFixed(2),
        warningRatioPercent: nextWarn,
        declarationFormCode: (input.declarationFormCode ?? current.declarationFormCode).trim() || "01/BĐS",
        policyNote: input.policyNote !== undefined ? input.policyNote : current.policyNote,
        updatedAt: new Date(),
      },
    })
    .returning();

  return mapConfigRow(userId, taxYear, saved);
}

function getQuarterFromDate(date: Date): 1 | 2 | 3 | 4 {
  const month = date.getMonth() + 1;
  if (month <= 3) return 1;
  if (month <= 6) return 2;
  if (month <= 9) return 3;
  return 4;
}

export async function generateRentalTaxReport(
  userId: string,
  role: string,
  params?: { taxYear?: number; quarter?: number | null; propertyId?: string },
): Promise<RentalTaxReportDto> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới xem được báo cáo thuế.", []);
  }

  const taxYear = params?.taxYear ?? new Date().getFullYear();
  const quarter =
    params?.quarter && [1, 2, 3, 4].includes(params.quarter)
      ? (params.quarter as 1 | 2 | 3 | 4)
      : null;

  const userProperties = await listProperties(userId, role);
  const configOwnerId = role === "owner" ? userId : userProperties[0]?.ownerId ?? userId;
  const config = await getTaxConfig(configOwnerId, taxYear);

  if (userProperties.length === 0) {
    return {
      taxYear,
      quarter,
      config,
      annualCollectedRevenueVnd: 0,
      periodCollectedRevenueVnd: 0,
      matchedInvoiceCount: 0,
      matchedPaymentCount: 0,
      thresholdProgressPercent: 0,
      nearThresholdWarning: false,
      exceedsThreshold: false,
      warningMessage: null,
      taxableRevenueVnd: 0,
      vatAmountVnd: 0,
      pitAmountVnd: 0,
      totalTaxPayableVnd: 0,
      byProperty: [],
      byQuarter: [1, 2, 3, 4].map((q) => ({
        quarter: q as 1 | 2 | 3 | 4,
        label: `Quý ${q}/${taxYear}`,
        paymentCount: 0,
        collectedRevenueVnd: 0,
        vatAmountVnd: 0,
        pitAmountVnd: 0,
      })),
      reconciliationRows: [],
    };
  }

  const targetPropertyIds =
    params?.propertyId &&
    params.propertyId !== "all" &&
    userProperties.some((p) => p.id === params.propertyId)
      ? [params.propertyId]
      : userProperties.map((p) => p.id);

  const db = getDatabase();
  const paymentRows = await db
    .select({
      paymentId: payments.id,
      invoiceId: invoices.id,
      invoiceStatus: invoices.status,
      invoiceTotalVnd: invoices.totalAmount,
      billingPeriodStart: invoices.billingPeriodStart,
      paidAmountVnd: payments.amount,
      paidAt: payments.paidAt,
      method: payments.method,
      propertyId: properties.id,
      propertyName: properties.name,
      roomNumber: rooms.roomNumber,
    })
    .from(payments)
    .innerJoin(invoices, eq(invoices.id, payments.invoiceId))
    .innerJoin(contracts, eq(contracts.id, invoices.contractId))
    .innerJoin(rooms, eq(rooms.id, contracts.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(inArray(properties.id, targetPropertyIds));

  // Filter strictly to selected taxYear & non-cancelled invoices so totals match collected invoices
  const yearPayments = paymentRows.filter((row) => {
    if (row.invoiceStatus === "cancelled") return false;
    return new Date(row.paidAt).getFullYear() === taxYear;
  });

  const annualCollectedRevenueVnd = yearPayments.reduce((sum, r) => sum + r.paidAmountVnd, 0);
  const exceedsThreshold =
    config.annualThresholdVnd > 0 ? annualCollectedRevenueVnd > config.annualThresholdVnd : true;
  const thresholdProgressPercent =
    config.annualThresholdVnd > 0
      ? Math.round((annualCollectedRevenueVnd / config.annualThresholdVnd) * 1000) / 10
      : 100;
  const nearThresholdWarning =
    !exceedsThreshold &&
    config.annualThresholdVnd > 0 &&
    thresholdProgressPercent >= config.warningRatioPercent;

  const filteredPeriodPayments = quarter
    ? yearPayments.filter((r) => getQuarterFromDate(new Date(r.paidAt)) === quarter)
    : yearPayments;

  const periodCollectedRevenueVnd = filteredPeriodPayments.reduce(
    (sum, r) => sum + r.paidAmountVnd,
    0,
  );
  const taxableRevenueVnd = exceedsThreshold ? periodCollectedRevenueVnd : 0;
  const vatAmountVnd = Math.round((taxableRevenueVnd * config.vatRatePercent) / 100);
  const pitAmountVnd = Math.round((taxableRevenueVnd * config.pitRatePercent) / 100);
  const totalTaxPayableVnd = vatAmountVnd + pitAmountVnd;

  // Property breakdown (for selected period)
  const propMap = new Map<
    string,
    { propertyName: string; invoiceIds: Set<string>; paymentCount: number; collectedRevenueVnd: number }
  >();
  for (const row of filteredPeriodPayments) {
    const entry = propMap.get(row.propertyId) ?? {
      propertyName: row.propertyName,
      invoiceIds: new Set<string>(),
      paymentCount: 0,
      collectedRevenueVnd: 0,
    };
    entry.invoiceIds.add(row.invoiceId);
    entry.paymentCount++;
    entry.collectedRevenueVnd += row.paidAmountVnd;
    propMap.set(row.propertyId, entry);
  }

  const byProperty: TaxPropertyBreakdown[] = Array.from(propMap.entries()).map(([propertyId, v]) => ({
    propertyId,
    propertyName: v.propertyName,
    invoiceCount: v.invoiceIds.size,
    paymentCount: v.paymentCount,
    collectedRevenueVnd: v.collectedRevenueVnd,
  }));

  // Quarterly breakdown (across whole year)
  const byQuarter: TaxQuarterBreakdown[] = ([1, 2, 3, 4] as const).map((q) => {
    const qRows = yearPayments.filter((r) => getQuarterFromDate(new Date(r.paidAt)) === q);
    const rev = qRows.reduce((sum, r) => sum + r.paidAmountVnd, 0);
    const taxable = exceedsThreshold ? rev : 0;
    return {
      quarter: q,
      label: `Quý ${q}/${taxYear}`,
      paymentCount: qRows.length,
      collectedRevenueVnd: rev,
      vatAmountVnd: Math.round((taxable * config.vatRatePercent) / 100),
      pitAmountVnd: Math.round((taxable * config.pitRatePercent) / 100),
    };
  });

  const reconciliationRows: TaxInvoiceReconciliationRow[] = filteredPeriodPayments.map((r) => ({
    paymentId: r.paymentId,
    invoiceId: r.invoiceId,
    propertyName: r.propertyName,
    roomNumber: r.roomNumber,
    billingPeriodStart: r.billingPeriodStart,
    paidAt: new Date(r.paidAt).toISOString(),
    invoiceTotalVnd: r.invoiceTotalVnd,
    paidAmountVnd: r.paidAmountVnd,
    method: r.method,
  }));

  const matchedInvoiceCount = new Set(filteredPeriodPayments.map((r) => r.invoiceId)).size;

  let warningMessage: string | null = null;
  if (exceedsThreshold) {
    warningMessage = `Doanh thu năm ${taxYear} (${annualCollectedRevenueVnd.toLocaleString("vi-VN")} đ) đã vượt ngưỡng miễn thuế (${config.annualThresholdVnd.toLocaleString("vi-VN")} đ). Cần kê khai Mẫu ${config.declarationFormCode}.`;
  } else if (nearThresholdWarning) {
    warningMessage = `Cảnh báo: Doanh thu năm ${taxYear} đã đạt ${thresholdProgressPercent}% ngưỡng cấu hình (${config.annualThresholdVnd.toLocaleString("vi-VN")} đ).`;
  }

  return {
    taxYear,
    quarter,
    config,
    annualCollectedRevenueVnd,
    periodCollectedRevenueVnd,
    matchedInvoiceCount,
    matchedPaymentCount: filteredPeriodPayments.length,
    thresholdProgressPercent,
    nearThresholdWarning,
    exceedsThreshold,
    warningMessage,
    taxableRevenueVnd,
    vatAmountVnd,
    pitAmountVnd,
    totalTaxPayableVnd,
    byProperty,
    byQuarter,
    reconciliationRows,
  };
}

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildTaxReportCsv(report: RentalTaxReportDto): string {
  const lines: string[] = [];
  lines.push(
    [
      "Tờ khai hỗ trợ",
      report.config.declarationFormCode,
      "Năm",
      report.taxYear,
      "Kỳ",
      report.quarter ? `Quý ${report.quarter}` : "Cả năm",
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  lines.push(
    [
      "Ngưỡng cấu hình (VNĐ)",
      report.config.annualThresholdVnd,
      "Thuế suất GTGT (%)",
      report.config.vatRatePercent,
      "Thuế suất TNCN (%)",
      report.config.pitRatePercent,
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  lines.push(
    [
      "Doanh thu thực thu năm (VNĐ)",
      report.annualCollectedRevenueVnd,
      "Doanh thu chịu thuế kỳ (VNĐ)",
      report.taxableRevenueVnd,
      "Thuế GTGT (VNĐ)",
      report.vatAmountVnd,
      "Thuế TNCN (VNĐ)",
      report.pitAmountVnd,
      "Tổng thuế phải nộp (VNĐ)",
      report.totalTaxPayableVnd,
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  lines.push("");
  lines.push(
    [
      "STT",
      "Tòa nhà",
      "Phòng",
      "Kỳ hóa đơn",
      "Ngày thu tiền",
      "Tổng hóa đơn (VNĐ)",
      "Số tiền thực thu (VNĐ)",
      "Phương thức",
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  report.reconciliationRows.forEach((row, index) => {
    lines.push(
      [
        index + 1,
        row.propertyName,
        row.roomNumber,
        row.billingPeriodStart,
        row.paidAt.slice(0, 10),
        row.invoiceTotalVnd,
        row.paidAmountVnd,
        row.method,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  });

  return `\uFEFF${lines.join("\n")}`;
}
