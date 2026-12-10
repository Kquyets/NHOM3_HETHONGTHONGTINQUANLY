import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  updateViewingAppointmentStatus,
  type AppointmentStatus,
} from "../../../../modules/explore/viewing-appointments.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

type Params = { params: Promise<{ appointmentId: string }> };

// PATCH /api/appointments/[appointmentId]
export async function PATCH(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { appointmentId } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const status = body?.status;

    if (status !== "pending" && status !== "confirmed" && status !== "cancelled") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Trạng thái lịch hẹn không hợp lệ."));
    }

    const appointment = await updateViewingAppointmentStatus(
      ctx.userId,
      ctx.role,
      appointmentId,
      status as AppointmentStatus,
    );
    return successResponse({ appointment });
  } catch (error) {
    return errorResponse(error);
  }
}
