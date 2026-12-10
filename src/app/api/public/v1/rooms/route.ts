import { type NextRequest } from "next/server";
import { toolLookupRooms } from "../../../../../modules/ai/ai-tools";
import { verifyApiKeyToken } from "../../../../../modules/integrations/api-key.service";
import { errorResponse, successResponse } from "../../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await verifyApiKeyToken(
      request.headers.get("authorization"),
      "rooms:read",
    );
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const data = await toolLookupRooms(
      { userId: auth.ownerId, role: "owner" },
      {
        roomNumber: searchParams.get("roomNumber") || undefined,
        status:
          statusParam === "ready" || statusParam === "maintenance" ? statusParam : undefined,
        propertyId: searchParams.get("propertyId") || undefined,
      },
    );
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
