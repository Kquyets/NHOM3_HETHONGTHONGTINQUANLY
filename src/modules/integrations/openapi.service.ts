import { z } from "zod";

export const PublicUnpaidInvoiceSchema = z.object({
  invoiceId: z.string().uuid(),
  propertyName: z.string(),
  roomNumber: z.string(),
  tenantName: z.string().nullable(),
  tenantPhone: z.string().nullable(),
  billingPeriod: z.string(),
  dueDate: z.string().nullable(),
  status: z.string(),
  totalAmount: z.number().int(),
  paidAmount: z.number().int(),
  remainingDebt: z.number().int(),
});

export const PublicUnpaidInvoicesResponseSchema = z.object({
  totalUnpaidInvoices: z.number().int(),
  totalDebtAmount: z.number().int(),
  invoices: z.array(PublicUnpaidInvoiceSchema),
});

export const PublicRoomSchema = z.object({
  propertyId: z.string().uuid(),
  propertyName: z.string(),
  roomId: z.string().uuid(),
  roomNumber: z.string(),
  monthlyRent: z.number().int(),
  status: z.enum(["ready", "maintenance"]),
  isOccupied: z.boolean(),
  tenantName: z.string().nullable(),
});

export const PublicRoomsResponseSchema = z.object({
  totalMatched: z.number().int(),
  rooms: z.array(PublicRoomSchema),
});

export const McpJsonRpcRequestSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string(), z.number()]).optional(),
  method: z.enum(["initialize", "tools/list", "tools/call"]),
  params: z.record(z.string(), z.unknown()).optional(),
});

export const McpJsonRpcResponseSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string(), z.number(), z.null()]),
  result: z.record(z.string(), z.unknown()).optional(),
  error: z
    .object({
      code: z.number().int(),
      message: z.string(),
    })
    .optional(),
});

function toOpenApiSchemaObject(schema: z.ZodType) {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

export function buildOpenApiSpec(serverUrl = "http://localhost:3000") {
  return {
    openapi: "3.1.0",
    info: {
      title: "HManagers Public Integration & Read-Only MCP API",
      version: "1.0.0",
      description:
        "Tài liệu OpenAPI 3.1 sinh trực tiếp từ Zod schemas cho chủ nhà tích hợp phần mềm kế toán, dashboard ngoài và máy chủ MCP (Claude Desktop / Cursor / Agent bên ngoài).",
    },
    servers: [{ url: serverUrl, description: "Current HManagers Instance" }],
    components: {
      securitySchemes: {
        bearerApiKey: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "hm_live_<hex>",
          description: "Scoped API key thuộc chủ nhà (khởi tạo tại /api-docs).",
        },
      },
      schemas: {
        UnpaidInvoicesResponse: toOpenApiSchemaObject(PublicUnpaidInvoicesResponseSchema),
        PublicRoomsResponse: toOpenApiSchemaObject(PublicRoomsResponseSchema),
        McpJsonRpcRequest: toOpenApiSchemaObject(McpJsonRpcRequestSchema),
        McpJsonRpcResponse: toOpenApiSchemaObject(McpJsonRpcResponseSchema),
      },
    },
    security: [{ bearerApiKey: [] }],
    paths: {
      "/api/public/v1/invoices": {
        get: {
          summary: "Tra cứu hóa đơn chưa thanh toán (Scope: invoices:read)",
          tags: ["Public API v1"],
          parameters: [
            {
              name: "roomNumber",
              in: "query",
              required: false,
              schema: { type: "string" },
              description: "Lọc theo mã phòng (ví dụ: 101).",
            },
          ],
          responses: {
            "200": {
              description: "Danh sách hóa đơn chưa thu thuộc phạm vi chủ nhà.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/UnpaidInvoicesResponse" },
                },
              },
            },
            "401": { description: "Thiếu hoặc sai API Key." },
            "403": { description: "API Key không có scope invoices:read." },
          },
        },
      },
      "/api/public/v1/rooms": {
        get: {
          summary: "Tra cứu danh sách phòng & trạng thái thuê (Scope: rooms:read)",
          tags: ["Public API v1"],
          parameters: [
            {
              name: "status",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["ready", "maintenance"] },
            },
          ],
          responses: {
            "200": {
              description: "Danh sách phòng theo chủ nhà.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/PublicRoomsResponse" },
                },
              },
            },
            "403": { description: "API Key không có scope rooms:read." },
          },
        },
      },
      "/api/mcp": {
        post: {
          summary: "Read-Only Model Context Protocol (MCP) JSON-RPC 2.0 Server",
          tags: ["MCP Server"],
          description:
            "Cho phép trợ lý AI bên ngoài (Claude, ChatGPT, Cursor) gọi trực tiếp 6 công cụ tra cứu dữ liệu chỉ đọc của chủ nhà theo đúng phạm vi quyền của API Key.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/McpJsonRpcRequest" },
              },
            },
          },
          responses: {
            "200": {
              description: "JSON-RPC 2.0 response theo chuẩn MCP.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/McpJsonRpcResponse" },
                },
              },
            },
          },
        },
      },
    },
  };
}
