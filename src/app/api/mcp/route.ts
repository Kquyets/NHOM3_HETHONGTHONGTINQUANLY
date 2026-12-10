import { type NextRequest } from "next/server";
import { handleMcpJsonRpcRequest } from "../../../modules/integrations/mcp-server.service";
import { errorResponse } from "../../../utils/api-response";

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const authHeader = request.headers.get("authorization");
    const body = await request.json().catch(() => ({}));
    const rpcResponse = await handleMcpJsonRpcRequest(authHeader, body);
    return Response.json(rpcResponse, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
