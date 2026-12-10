import { type NextRequest } from "next/server";
import { handleMcpJsonRpcRequest } from "../../../modules/integrations/mcp-server.service";
import { McpJsonRpcRequestSchema } from "../../../modules/integrations/openapi.service";
import { errorResponse } from "../../../utils/api-response";
import { parseJsonBody } from "../../../utils/validation";

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const authHeader = request.headers.get("authorization");
    const body = await parseJsonBody(
      request,
      McpJsonRpcRequestSchema,
      "Yêu cầu MCP JSON-RPC 2.0 không hợp lệ.",
    );
    const rpcResponse = await handleMcpJsonRpcRequest(authHeader, body);
    return Response.json(rpcResponse, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
