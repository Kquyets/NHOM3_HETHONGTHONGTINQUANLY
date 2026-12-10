import { type NextRequest } from "next/server";
import { buildOpenApiSpec } from "../../../modules/integrations/openapi.service";

export async function GET(request: NextRequest): Promise<Response> {
  const url = new URL(request.url);
  const serverUrl = `${url.protocol}//${url.host}`;
  const spec = buildOpenApiSpec(serverUrl);
  return Response.json(spec, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
