import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { reviewRentalApplication } from "../../../../modules/applications/application.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

type Params = { params: Promise<{ id: string }> };

// PATCH /api/applications/[id]
export async function PATCH(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

    if (!body || typeof body !== "object") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Request body must be JSON."));
    }

    const decision = body.status;
    if (decision !== "approved" && decision !== "rejected") {
      return errorResponse(
        new AppError("VALIDATION_ERROR", "Trạng thái duyệt phải là 'approved' hoặc 'rejected'."),
      );
    }

    const application = await reviewRentalApplication(
      ctx.userId,
      ctx.role,
      id,
      decision,
      typeof body.rejectionReason === "string" ? body.rejectionReason : null,
    );

    return successResponse({ application });
  } catch (error) {
    return errorResponse(error);
  }
}
