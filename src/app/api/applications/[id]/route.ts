import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { reviewRentalApplication } from "../../../../modules/applications/application.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const ReviewApplicationSchema = z.object({
  status: z.enum(["approved", "rejected"], {
    message: "Trạng thái duyệt phải là 'approved' hoặc 'rejected'.",
  }),
  rejectionReason: z.string().nullable().optional(),
});

type Params = { params: Promise<{ id: string }> };

// PATCH /api/applications/[id]
export async function PATCH(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { id } = await params;
    const body = await parseJsonBody(
      request,
      ReviewApplicationSchema,
      "Request body must be JSON.",
    );

    const application = await reviewRentalApplication(
      ctx.userId,
      ctx.role,
      id,
      body.status,
      body.rejectionReason ?? null,
    );

    return successResponse({ application });
  } catch (error) {
    return errorResponse(error);
  }
}
