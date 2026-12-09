import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../../lib/auth/with-auth";
import { convertApplicationToContract } from "../../../../../modules/applications/application.service";
import { errorResponse, successResponse } from "../../../../../utils/api-response";

type Params = { params: Promise<{ id: string }> };

// POST /api/applications/[id]/convert-to-contract
export async function POST(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { id } = await params;
    const result = await convertApplicationToContract(ctx.userId, ctx.role, id);
    return successResponse(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
