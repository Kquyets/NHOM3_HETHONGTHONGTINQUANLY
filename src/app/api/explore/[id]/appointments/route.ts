import { type NextRequest } from "next/server";
import { AppError } from "../../../../../errors/app-error";
import { createViewingAppointment } from "../../../../../modules/explore/viewing-appointments.service";
import { errorResponse, successResponse } from "../../../../../utils/api-response";

type Params = { params: Promise<{ id: string }> };

// POST /api/explore/[id]/appointments
export async function POST(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

    if (!body || typeof body !== "object") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Dữ liệu đặt lịch không hợp lệ."));
    }

    const appointment = await createViewingAppointment({
      roomId: id,
      applicantName: typeof body.applicantName === "string" ? body.applicantName : "",
      applicantPhone: typeof body.applicantPhone === "string" ? body.applicantPhone : "",
      applicantEmail: typeof body.applicantEmail === "string" ? body.applicantEmail : null,
      preferredDate: typeof body.preferredDate === "string" ? body.preferredDate : "",
      notes: typeof body.notes === "string" ? body.notes : null,
    });

    return successResponse({ appointment }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
