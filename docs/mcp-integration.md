# Hướng dẫn Tích hợp OpenAPI 3.1 & Máy chủ MCP (STT 13)

Hệ thống HManagers cung cấp tài liệu OpenAPI 3.1 sinh tự động từ Zod schemas và một máy chủ **Model Context Protocol (MCP)** chỉ đọc qua JSON-RPC 2.0 để các trợ lý AI bên ngoài (Claude Desktop, Cursor, ChatGPT Custom Actions) hoặc phần mềm bên thứ ba tra cứu dữ liệu vận hành nhà trọ một cách an toàn.

## 1. Quản lý API Key theo chủ nhà & phạm vi quyền

Truy cập trang `/api-docs` (dành cho chủ nhà) hoặc gọi `/api/integrations/api-keys`:

- API Key có tiền tố `hm_live_...` và chỉ hiển thị bản gốc **một lần duy nhất** lúc tạo.
- Database (`api_keys`) chỉ lưu **hash SHA-256** (`key_hash`) cùng `key_prefix` và danh sách `scopes`.
- Các phạm vi quyền đọc hỗ trợ (`VALID_API_SCOPES`):
  - `invoices:read` — Tra cứu hóa đơn chưa thanh toán / công nợ
  - `rooms:read` — Tra cứu phòng trọ, đơn giá thuê, trạng thái phòng
  - `contracts:read` — Tra cứu hợp đồng đang hiệu lực / sắp hết hạn
  - `tenants:read` — Tra cứu danh bạ khách thuê hiện tại
  - `maintenance:read` — Tra cứu yêu cầu bảo trì, sửa chữa
  - `stats:read` — Tra cứu tổng quan công suất và tài chính

## 2. Public REST API v1 & OpenAPI 3.1 Spec

- **OpenAPI 3.1 JSON Spec**: `GET /api/openapi.json`
- **Public API v1** (bắt buộc header `Authorization: Bearer hm_live_...`):
  - `GET /api/public/v1/invoices?roomNumber=101` (yêu cầu scope `invoices:read`)
  - `GET /api/public/v1/rooms?status=ready` (yêu cầu scope `rooms:read`)

## 3. Kết nối Máy chủ MCP chỉ đọc (`POST /api/mcp`)

Máy chủ MCP triển khai JSON-RPC 2.0 với 3 phương thức:
1. `initialize` — Trả về `protocolVersion: "2024-11-05"` và `serverInfo`.
2. `tools/list` — Liệt kê các công cụ chỉ đọc phù hợp với scope của API Key.
3. `tools/call` — Thực thi 1 trong 6 công cụ tra cứu chỉ đọc (`lookup_unpaid_invoices`, `lookup_rooms`, `lookup_contracts`, `lookup_tenants`, `lookup_maintenance`, `get_overview_stats`) thuộc đúng phạm vi chủ nhà (`ownerId`). Không có công cụ ghi nào được phơi ra qua MCP.

### Ví dụ gọi kiểm tra bằng curl

```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer hm_live_your_key_here" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": { "name": "lookup_unpaid_invoices", "arguments": {} }
  }'
```
