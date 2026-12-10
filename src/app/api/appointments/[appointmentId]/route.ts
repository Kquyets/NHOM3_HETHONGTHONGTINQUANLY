import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  updateViewingAppointmentStatus,
} from "../../../../modules/explore/viewing-appointments.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const UpdateAppointmentSchema = z.object({
  status: z.enum(["pending", "confirmed", "cancelled"], {
    message: "Trạng thái lịch hẹn không hợp lệ.",
  }),
});

type Params = { params: Promise<{ appointmentId: string }> };

// PATCH /api/appointments/[appointmentId]
export async function PATCH(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { appointmentId } = await params;
    const body = await parseJsonBody(
      request,
      UpdateAppointmentSchema,
      "Trạng thái lịch hẹn không hợp lệ.",
    );

    const appointment = await updateViewingAppointmentStatus(
      ctx.userId,
      ctx.role,
      appointmentId,
      body.status,
    );
    return successResponse({ appointment });
  } catch (error) {
    return errorResponse(error);
  }
}
