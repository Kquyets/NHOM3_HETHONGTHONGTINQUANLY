import type { AiActionDraftDto } from "../../modules/ai/ai-agent.service";

export type ChatItem = {
  id: string;
  role: "user" | "model";
  text: string;
  toolsUsed?: string[];
  suggestions?: string[];
  actionDraft?: AiActionDraftDto;
  timestamp: Date;
};

export const INITIAL_OWNER_SUGGESTIONS = [
  "Tháng này có bao nhiêu phòng chưa thanh toán?",
  "Hợp đồng nào sắp hết hạn trong 30 ngày?",
  "Doanh thu và tỷ lệ lấp đầy tháng này",
  "Danh sách các phòng đang trống",
];

export const INITIAL_TENANT_SUGGESTIONS = [
  "Hóa đơn tháng này của phòng tôi là bao nhiêu?",
  "Chỉ số điện nước phòng tôi tháng này",
  "Nội quy an ninh và giờ giấc nhà trọ",
];
