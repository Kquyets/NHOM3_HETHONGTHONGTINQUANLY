import {
  ArrowsClockwise,
  CheckCircle,
  Clock,
  Door,
  Drop,
  Lightning,
  WarningCircle,
  WifiHigh,
  Wrench,
} from "@phosphor-icons/react";
import type {
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
} from "../../modules/maintenance/maintenance.service";

export const CATEGORY_CONFIG: Record<
  MaintenanceCategory,
  { label: string; Icon: React.ElementType; color: string }
> = {
  electrical: { label: "Điện sinh hoạt", Icon: Lightning, color: "#eab308" },
  plumbing: { label: "Nước & Vệ sinh", Icon: Drop, color: "#06b6d4" },
  appliance: { label: "Thiết bị điện tử", Icon: Wrench, color: "#f97316" },
  internet: { label: "Mạng WiFi", Icon: WifiHigh, color: "#8b5cf6" },
  structural: { label: "Cửa, tường, nhà", Icon: Door, color: "#64748b" },
  other: { label: "Khác", Icon: Wrench, color: "#94a3b8" },
};

export const PRIORITY_CONFIG: Record<
  MaintenancePriority,
  { label: string; badgeCls: string }
> = {
  urgent: { label: "Khẩn cấp", badgeCls: "badge" },
  high: { label: "Ưu tiên cao", badgeCls: "badge maintenance" },
  medium: { label: "Trung bình", badgeCls: "badge" },
  low: { label: "Thấp", badgeCls: "badge" },
};

export const STATUS_CONFIG: Record<
  MaintenanceStatus,
  { label: string; cls: string; Icon: React.ElementType }
> = {
  pending: { label: "Chờ tiếp nhận", cls: "badge maintenance", Icon: Clock },
  in_progress: { label: "Đang xử lý", cls: "badge", Icon: ArrowsClockwise },
  resolved: { label: "Đã giải quyết", cls: "badge ready", Icon: CheckCircle },
  cancelled: { label: "Đã hủy", cls: "badge", Icon: WarningCircle },
};
