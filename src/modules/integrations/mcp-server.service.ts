import { z } from "zod";
import {
  toolGetOverviewStats,
  toolLookupContracts,
  toolLookupMaintenanceRequests,
  toolLookupRooms,
  toolLookupTenants,
  toolLookupUnpaidInvoices,
  type AuthContext,
} from "../ai/ai-tools";
import { verifyApiKeyToken, type ApiKeyScope } from "./api-key.service";
import { McpJsonRpcRequestSchema } from "./openapi.service";

type McpToolDef = {
  name: string;
  description: string;
  requiredScope: ApiKeyScope;
  inputSchema: Record<string, unknown>;
  execute: (ctx: AuthContext, args: Record<string, unknown>) => Promise<unknown>;
};

const MCP_READ_ONLY_TOOLS: McpToolDef[] = [
  {
    name: "lookup_unpaid_invoices",
    description: "Tra cứu danh sách hóa đơn chưa thanh toán / công nợ khách thuê (chỉ đọc).",
    requiredScope: "invoices:read",
    inputSchema: z.toJSONSchema(
      z.object({
        roomNumber: z.string().optional(),
        propertyId: z.string().optional(),
      }),
    ) as Record<string, unknown>,
    execute: (ctx, args) =>
      toolLookupUnpaidInvoices(ctx, {
        roomNumber: typeof args.roomNumber === "string" ? args.roomNumber : undefined,
        propertyId: typeof args.propertyId === "string" ? args.propertyId : undefined,
      }),
  },
  {
    name: "lookup_rooms",
    description: "Tra cứu phòng trọ, giá thuê và khách đang thuê (chỉ đọc).",
    requiredScope: "rooms:read",
    inputSchema: z.toJSONSchema(
      z.object({
        roomNumber: z.string().optional(),
        status: z.enum(["ready", "maintenance"]).optional(),
        propertyId: z.string().optional(),
      }),
    ) as Record<string, unknown>,
    execute: (ctx, args) =>
      toolLookupRooms(ctx, {
        roomNumber: typeof args.roomNumber === "string" ? args.roomNumber : undefined,
        status:
          args.status === "ready" || args.status === "maintenance" ? args.status : undefined,
        propertyId: typeof args.propertyId === "string" ? args.propertyId : undefined,
      }),
  },
  {
    name: "lookup_contracts",
    description: "Tra cứu hợp đồng thuê đang hiệu lực hoặc sắp hết hạn (chỉ đọc).",
    requiredScope: "contracts:read",
    inputSchema: z.toJSONSchema(
      z.object({
        roomNumber: z.string().optional(),
        expiringWithinDays: z.number().int().optional(),
      }),
    ) as Record<string, unknown>,
    execute: (ctx, args) =>
      toolLookupContracts(ctx, {
        roomNumber: typeof args.roomNumber === "string" ? args.roomNumber : undefined,
        expiringWithinDays:
          typeof args.expiringWithinDays === "number" ? args.expiringWithinDays : undefined,
      }),
  },
  {
    name: "lookup_maintenance",
    description: "Tra cứu yêu cầu sửa chữa & bảo trì theo trạng thái (chỉ đọc).",
    requiredScope: "maintenance:read",
    inputSchema: z.toJSONSchema(
      z.object({
        status: z.string().optional(),
        propertyId: z.string().optional(),
      }),
    ) as Record<string, unknown>,
    execute: (ctx, args) =>
      toolLookupMaintenanceRequests(ctx, {
        status: typeof args.status === "string" ? args.status : undefined,
        propertyId: typeof args.propertyId === "string" ? args.propertyId : undefined,
      }),
  },
  {
    name: "lookup_tenants",
    description: "Tra cứu danh bạ khách thuê hiện tại (chỉ đọc).",
    requiredScope: "tenants:read",
    inputSchema: z.toJSONSchema(
      z.object({
        search: z.string().optional(),
        phone: z.string().optional(),
      }),
    ) as Record<string, unknown>,
    execute: (ctx, args) =>
      toolLookupTenants(ctx, {
        search: typeof args.search === "string" ? args.search : undefined,
        phone: typeof args.phone === "string" ? args.phone : undefined,
      }),
  },
  {
    name: "get_overview_stats",
    description: "Tổng hợp doanh thu, tỷ lệ lấp đầy và công nợ toàn khu trọ (chỉ đọc).",
    requiredScope: "stats:read",
    inputSchema: z.toJSONSchema(
      z.object({
        propertyId: z.string().optional(),
        month: z.number().int().optional(),
        year: z.number().int().optional(),
      }),
    ) as Record<string, unknown>,
    execute: (ctx, args) =>
      toolGetOverviewStats(ctx, {
        propertyId: typeof args.propertyId === "string" ? args.propertyId : undefined,
        month: typeof args.month === "number" ? args.month : undefined,
        year: typeof args.year === "number" ? args.year : undefined,
      }),
  },
];

export async function handleMcpJsonRpcRequest(
  authorizationHeader: string | null | undefined,
  rawBody: unknown,
) {
  const parsed = McpJsonRpcRequestSchema.safeParse(rawBody);
  const rpcId =
    typeof rawBody === "object" && rawBody !== null && "id" in rawBody
      ? ((rawBody as { id?: string | number }).id ?? null)
      : null;

  if (!parsed.success) {
    return {
      jsonrpc: "2.0" as const,
      id: rpcId,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 MCP request" },
    };
  }

  const req = parsed.data;

  if (req.method === "initialize") {
    await verifyApiKeyToken(authorizationHeader);
    return {
      jsonrpc: "2.0" as const,
      id: req.id ?? null,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "hmanagers-mcp", version: "1.0.0" },
      },
    };
  }

  if (req.method === "tools/list") {
    const auth = await verifyApiKeyToken(authorizationHeader);
    const scopeSet = new Set(auth.scopes);
    const availableTools = MCP_READ_ONLY_TOOLS.filter((t) => scopeSet.has(t.requiredScope)).map(
      (t) => ({
        name: t.name,
        description: `${t.description} [Scope: ${t.requiredScope}]`,
        inputSchema: t.inputSchema,
      }),
    );

    return {
      jsonrpc: "2.0" as const,
      id: req.id ?? null,
      result: { tools: availableTools },
    };
  }

  // tools/call
  const params = req.params ?? {};
  const toolName = typeof params.name === "string" ? params.name : "";
  const toolDef = MCP_READ_ONLY_TOOLS.find((t) => t.name === toolName);

  if (!toolDef) {
    await verifyApiKeyToken(authorizationHeader);
    return {
      jsonrpc: "2.0" as const,
      id: req.id ?? null,
      error: { code: -32601, message: `Unknown or unsupported read-only tool: ${toolName}` },
    };
  }

  // Verify API key and required scope in a single DB lookup
  const scopedAuth = await verifyApiKeyToken(authorizationHeader, toolDef.requiredScope);
  const args =
    typeof params.arguments === "object" && params.arguments !== null
      ? (params.arguments as Record<string, unknown>)
      : {};

  const data = await toolDef.execute(
    { userId: scopedAuth.ownerId, role: "owner" },
    args,
  );

  return {
    jsonrpc: "2.0" as const,
    id: req.id ?? null,
    result: {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
      isError: false,
    },
  };
}
