import { type NextRequest } from "next/server";
import { toolLookupUnpaidInvoices } from "../../../../../modules/ai/ai-tools";
import { verifyApiKeyToken } from "../../../../../modules/integrations/api-key.service";
import { errorResponse, successResponse } from "../../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await verifyApiKeyToken(
      request.headers.get("authorization"),
      "invoices:read",
    );
    const { searchParams } = new URL(request.url);
    const data = await toolLookupUnpaidInvoices(
      { userId: auth.ownerId, role: "owner" },
      {
        roomNumber: searchParams.get("roomNumber") || undefined,
        propertyId: searchParams.get("propertyId") || undefined,
      },
    );
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
