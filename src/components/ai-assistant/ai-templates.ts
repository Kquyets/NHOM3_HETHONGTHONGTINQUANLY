import {
  Buildings,
  ChartBar,
  FileText,
  Lightning,
  Receipt,
  ShieldCheck,
  Sparkle,
  Users,
  Wrench,
} from "@phosphor-icons/react";

export const OWNER_TEMPLATE_CATEGORIES = [
  {
    icon: Receipt,
    label: "Công nợ & Hóa đơn",
    queries: [
      "Tháng này có bao nhiêu phòng chưa thanh toán?",
      "Tổng số tiền nợ hiện tại là bao nhiêu?",
      "Phòng nào có hóa đơn quá hạn?",
    ],
  },
  {
    icon: Buildings,
    label: "Phòng & Lấp đầy",
    queries: [
      "Danh sách các phòng đang trống hiện tại",
      "Phòng 101 tình trạng thế nào?",
      "Tỷ lệ lấp đầy phòng tháng này",
    ],
  },
  {
    icon: FileText,
    label: "Hợp đồng & Đáo hạn",
    queries: [
      "Hợp đồng nào sắp hết hạn trong 30 ngày?",
      "Hợp đồng phòng 101 còn bao nhiêu ngày?",
      "Hợp đồng nào sắp hết hạn trong 7 ngày tới?",
    ],
  },
  {
    icon: ChartBar,
    label: "Doanh thu & Tiện ích",
    queries: [
      "Doanh thu tháng này là bao nhiêu?",
      "Báo cáo tổng quan vận hành tháng này",
      "Tiêu thụ điện nước tháng này thế nào?",
    ],
  },
  {
    icon: Wrench,
    label: "Sự cố & Bảo trì",
    queries: [
      "Có sự cố sửa chữa nào chưa giải quyết không?",
      "Danh sách báo hỏng hóc thiết bị",
    ],
  },
  {
    icon: Users,
    label: "Khách thuê",
    queries: ["Danh bạ khách thuê đang ở trọ", "Tìm khách thuê theo phòng"],
  },
  {
    icon: Sparkle,
    label: "Tác vụ AI (Chờ chủ nhà duyệt)",
    queries: [
      "Lập hóa đơn tháng 12 cho nhà A",
      "Soạn tin nhắc nợ các phòng chưa thanh toán",
      "Phân loại và gán yêu cầu sửa chữa đang chờ",
    ],
  },
];

export const TENANT_TEMPLATE_CATEGORIES = [
  {
    icon: Receipt,
    label: "Hóa đơn & Tiền phòng",
    queries: [
      "Hóa đơn tháng này của phòng tôi là bao nhiêu?",
      "Hạn thanh toán tiền phòng khi nào?",
      "Tôi có khoản nợ hay hóa đơn nào chưa đóng không?",
    ],
  },
  {
    icon: Lightning,
    label: "Điện & Nước phòng tôi",
    queries: [
      "Chỉ số điện nước phòng tôi tháng này thế nào?",
      "Đơn giá điện và nước tính như thế nào?",
      "Cách kiểm tra số điện nước chốt hàng tháng",
    ],
  },
  {
    icon: ShieldCheck,
    label: "Nội quy & An ninh",
    queries: [
      "Giờ giấc đóng mở cửa và an ninh nhà trọ thế nào?",
      "Quy định về rác thải và vệ sinh chung khu trọ",
      "Khách hoặc bạn bè đến chơi qua đêm cần lưu ý gì?",
      "Quy định an toàn phòng cháy chữa cháy (PCCC) trong phòng",
    ],
  },
  {
    icon: Wrench,
    label: "Báo hỏng & Sửa chữa",
    queries: [
      "Làm thế nào để gửi yêu cầu sửa chữa thiết bị?",
      "Thời gian thợ đến khắc phục sự cố thường là bao lâu?",
      "Hỏng bóng đèn hoặc vòi nước ai chịu chi phí?",
    ],
  },
  {
    icon: FileText,
    label: "Hợp đồng & Tạm trú",
    queries: [
      "Hợp đồng thuê phòng của tôi có hiệu lực đến khi nào?",
      "Thủ tục khai báo tạm trú CT01 cần chuẩn bị những gì?",
      "Quy định báo trước khi hết hạn hợp đồng hoặc trả phòng",
    ],
  },
];
