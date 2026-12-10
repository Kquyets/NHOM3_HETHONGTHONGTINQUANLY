import { type NextRequest } from "next/server";
import { z } from "zod";
import { createViewingAppointment } from "../../../../../modules/explore/viewing-appointments.service";
import { errorResponse, successResponse } from "../../../../../utils/api-response";
import { parseJsonBody } from "../../../../../utils/validation";

const CreateAppointmentSchema = z.object({
  applicantName: z.string().trim().min(2, "Họ tên người hẹn xem phòng không hợp lệ."),
  applicantPhone: z.string().trim().min(6, "Số điện thoại liên hệ không hợp lệ."),
  applicantEmail: z.string().nullable().optional(),
  preferredDate: z.string().trim().min(1, "Ngày hẹn xem phòng không được để trống."),
  notes: z.string().nullable().optional(),
});

type Params = { params: Promise<{ id: string }> };

// POST /api/explore/[id]/appointments
export async function POST(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const { id } = await params;
    const body = await parseJsonBody(
      request,
      CreateAppointmentSchema,
      "Dữ liệu đặt lịch không hợp lệ.",
    );

    const appointment = await createViewingAppointment({
      roomId: id,
      applicantName: body.applicantName,
      applicantPhone: body.applicantPhone,
      applicantEmail: body.applicantEmail ?? null,
      preferredDate: body.preferredDate,
      notes: body.notes ?? null,
    });

    return successResponse({ appointment }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
