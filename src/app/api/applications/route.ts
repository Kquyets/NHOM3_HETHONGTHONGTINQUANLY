import { type NextRequest } from "next/server";
import { AppError } from "../../../errors/app-error";
import { verifyAccessToken } from "../../../lib/auth/jwt";
import { requireAuthContext } from "../../../lib/auth/with-auth";
import {
  listRentalApplications,
  submitRentalApplication,
} from "../../../modules/applications/application.service";
import { errorResponse, successResponse } from "../../../utils/api-response";

function extractOptionalUserId(request: NextRequest): string | null {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return null;
    const token = authHeader.slice(7).trim();
    const payload = verifyAccessToken(token);
    return payload.sub;
  } catch {
    return null;
  }
}

// GET /api/applications
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const applications = await listRentalApplications(ctx.userId, ctx.role);
    return successResponse({ applications });
  } catch (error) {
    return errorResponse(error);
  }
}

// POST /api/applications
export async function POST(request: NextRequest): Promise<Response> {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return errorResponse(new AppError("VALIDATION_ERROR", "Dữ liệu đơn đăng ký không hợp lệ."));
    }

    const userId = extractOptionalUserId(request);
    const application = await submitRentalApplication({
      roomId: typeof body.roomId === "string" ? body.roomId : "",
      userId,
      fullName: typeof body.fullName === "string" ? body.fullName : "",
      phone: typeof body.phone === "string" ? body.phone : "",
      email: typeof body.email === "string" ? body.email : null,
      nationalId: typeof body.nationalId === "string" ? body.nationalId : null,
      birthDate: typeof body.birthDate === "string" ? body.birthDate : null,
      permanentAddress:
        typeof body.permanentAddress === "string" ? body.permanentAddress : null,
      desiredMoveInDate:
        typeof body.desiredMoveInDate === "string" ? body.desiredMoveInDate : "",
      desiredEndDate:
        typeof body.desiredEndDate === "string" ? body.desiredEndDate : null,
      occupantsCount:
        body.occupantsCount !== undefined ? Number(body.occupantsCount) : 1,
      notes: typeof body.notes === "string" ? body.notes : null,
      qrScanned: Boolean(body.qrScanned),
    });

    return successResponse({ application }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
