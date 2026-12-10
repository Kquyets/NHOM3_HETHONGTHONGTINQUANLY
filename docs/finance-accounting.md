# Tài liệu Kế toán Bút toán kép & Thuế Cho thuê nhà 01/BĐS (STT 9 & 10)

## 1. Báo cáo Kê khai Thuế 01/BĐS (`tax_report.service.ts`)

- **Nguồn số liệu**: Tổng hợp trực tiếp từ các phiếu thu thực tế (`payments`) gắn với hóa đơn không ở trạng thái `cancelled`, đảm bảo tổng doanh thu kê khai khớp 100% với tổng hóa đơn đã thu.
- **Tham số cấu hình động (`tax_configs`)**: Lưu riêng theo `(owner_id, tax_year)` trong PostgreSQL (không viết cứng ngưỡng miễn thuế hay thuế suất trong mã nguồn):
  - `annualThresholdVnd` (mặc định tham chiếu: `500.000.000` đ/năm — điều chỉnh trực tiếp qua `PUT /api/finance/tax-report` hoặc tab **Kê khai thuế 01/BĐS** trên `/transactions`).
  - `vatRatePercent` (mặc định `5.00%`), `pitRatePercent` (mặc định `5.00%`).
  - `warningRatioPercent` (mặc định `85%`) — tự động hiển thị cảnh báo sớm khi doanh thu năm tiệm cận ngưỡng.
  - `declarationFormCode` (mặc định `01/BĐS`).
- **Xuất Excel/CSV**: `GET /api/finance/tax-report/export?taxYear=2026` trả về file CSV mã hóa UTF-8 BOM tương thích Microsoft Excel.

## 2. Sổ cái Kế toán Bút toán kép (`accounting.service.ts`)

Mọi bút toán trong `ledger_entries` + `ledger_lines` đều bắt buộc thỏa mãn cân bằng **Tổng Nợ = Tổng Có** (`totalDebit === totalCredit`):

| Nghiệp vụ (`entry_type`) | Tài khoản Nợ (`debit`) | Tài khoản Có (`credit`) |
| --- | --- | --- |
| `rent_payment` (Thu tiền phòng) | `111` Tiền mặt / Ngân hàng | `511` Doanh thu cho thuê & dịch vụ |
| `deposit_receive` (Nhận tiền cọc) | `111` Tiền mặt / Ngân hàng | `344` Tiền cọc giữ của khách thuê |
| `deposit_refund` (Hoàn cọc thanh lý) | `344` Hoàn trả tiền cọc khách thuê | `111` Tiền mặt / Ngân hàng |
| `maintenance_expense` (Chi sửa chữa) | `642` Chi phí sửa chữa & bảo trì | `111` Tiền mặt / Ngân hàng |

- **Công nợ khách thuê (`GET /api/finance/receivables`)**: Tổng hợp từ các hóa đơn `issued` và `partially_paid` còn dư nợ, khớp danh sách hóa đơn chưa thu.
- **Xuất CSV Sổ cái**: `GET /api/finance/ledger/export`.

## 3. Đối soát tự động Webhook Ngân hàng (`POST /api/webhooks/bank`)

- Hỗ trợ payload từ SePay / Casso / VietQR với header tùy chọn `x-webhook-secret` khớp `BANK_WEBHOOK_SECRET` (hoặc phiên đăng nhập `owner`/`manager` khi kiểm thử trong ứng dụng).
- Tự động phân tích nội dung chuyển khoản dạng `TT P101 202612`, `P.101 2026-12` hoặc `Phong 101 12/2026`.
- Đảm bảo tính idempotent theo cặp `(provider, transaction_ref)` trong `bank_webhook_logs` (tránh ghi nhận trùng khi webhook retry).
