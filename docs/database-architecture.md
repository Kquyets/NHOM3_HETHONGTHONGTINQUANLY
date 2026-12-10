# Kiến trúc Cơ sở dữ liệu & Lịch sử Migration (318 Cột)

Hệ thống sử dụng **PostgreSQL 16** kết hợp **Drizzle ORM** (`src/lib/database/schema.ts`), kiểm tra tự động qua `src/scripts/verify-db-schema.ts` (**318 cột** đồng bộ trên DB).

## Danh sách Migration (`drizzle/`)

| Migration | Nội dung chính |
| --- | --- |
| `0000_core_schema.sql` | Bảng lõi: `users`, `refresh_tokens`, `properties`, `property_members`, `rooms`, `tenants`, `contracts`, `contract_tenants`, `utility_rates`, `meter_readings`, `invoices`, `invoice_items`, `payments` |
| `0001_bank_and_maintenance.sql` | Thông tin VietQR ngân hàng trên tòa nhà và bảng `maintenance_requests` |
| `0002_add_property_id_to_maintenance.sql` | Liên kết `property_id` cho sự cố bảo trì |
| `0003_notifications_and_user_profile.sql` | Bảng `notifications` và mở rộng hồ sơ người dùng |
| `0004_public_listings.sql` | Trường đăng tin công khai cho sàn `/explore` |
| `0005_management_system_enhancements.sql` | Mở rộng quản lý phòng, tiện ích và thanh lý hợp đồng |
| `0006_maintenance_cost_contractor.sql` | Chi phí sửa chữa, người chịu phí và thợ/nhà thầu |
| `0007_tenant_created_by.sql` | Theo dõi `created_by_user_id` cho danh bạ khách thuê |
| `0008_electronic_contract_signing.sql` | Chữ ký hợp đồng điện tử (`contract_signatures`, `contract_signing_otps`, `content_hash`, `version`) |
| `0009_web_push.sql` | Đăng ký thiết bị Web Push (`push_subscriptions`) |
| `0010_explore_indexes_and_appointments.sql` | Chỉ mục tìm phòng `/explore` và bảng `viewing_appointments` |
| `0011_rental_applications.sql` | Đơn đăng ký thuê trực tuyến (`rental_applications`) hỗ trợ điền từ QR CCCD |
| `0012_auto_reminders.sql` | Tùy chọn kênh nhắc (`notification_preferences`) và nhật ký gửi (`reminder_logs`) |
| `0013_ai_agent_actions.sql` | Bản nháp tác vụ AI chờ duyệt (`ai_action_drafts`) và audit log (`ai_action_logs`) |
| `0014_tax_declaration.sql` | Tham số cấu hình thuế 01/BĐS theo chủ nhà & năm (`tax_configs`) |
| `0015_double_entry_accounting.sql` | Sổ cái bút toán kép (`ledger_entries`, `ledger_lines`) và `bank_webhook_logs` |
| `0016_public_api_mcp.sql` | Khóa API phân quyền (`api_keys`) cho OpenAPI & máy chủ MCP |

## Lệnh vận hành DB

```bash
npm run db:migrate
npx tsx --env-file-if-exists=.env.local src/scripts/verify-db-schema.ts
npm run db:seed
```
