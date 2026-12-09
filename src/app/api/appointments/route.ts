import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../lib/auth/with-auth";
import { listViewingAppointments } from "../../../modules/explore/viewing-appointments.service";
import { errorResponse, successResponse } from "../../../utils/api-response";

// GET /api/appointments
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const appointments = await listViewingAppointments(ctx.userId, ctx.role);
    return successResponse({ appointments });
  } catch (error) {
    return errorResponse(error);
  }
}
