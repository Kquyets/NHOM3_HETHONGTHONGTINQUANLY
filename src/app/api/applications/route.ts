import { type NextRequest } from "next/server";
import { z } from "zod";
import { verifyAccessToken } from "../../../lib/auth/jwt";
import { requireAuthContext } from "../../../lib/auth/with-auth";
import {
  listRentalApplications,
  submitRentalApplication,
} from "../../../modules/applications/application.service";
import { errorResponse, successResponse } from "../../../utils/api-response";
import { parseJsonBody } from "../../../utils/validation";

const SubmitApplicationSchema = z.object({
  roomId: z.string().trim().min(1, "Mã phòng không được để trống."),
  fullName: z.string().trim().min(1, "Họ tên không được để trống."),
  phone: z.string().trim().min(1, "Số điện thoại không được để trống."),
  email: z.string().nullable().optional(),
  nationalId: z.string().nullable().optional(),
  birthDate: z.string().nullable().optional(),
  permanentAddress: z.string().nullable().optional(),
  desiredMoveInDate: z.string().trim().min(1, "Ngày dọn vào dự kiến không được để trống."),
  desiredEndDate: z.string().nullable().optional(),
  occupantsCount: z.coerce.number().int().min(1).max(20).optional(),
  notes: z.string().nullable().optional(),
  qrScanned: z.boolean().optional(),
});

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
    const body = await parseJsonBody(
      request,
      SubmitApplicationSchema,
      "Dữ liệu đơn đăng ký không hợp lệ.",
    );

    const userId = extractOptionalUserId(request);
    const application = await submitRentalApplication({
      roomId: body.roomId,
      userId,
      fullName: body.fullName,
      phone: body.phone,
      email: body.email ?? null,
      nationalId: body.nationalId ?? null,
      birthDate: body.birthDate ?? null,
      permanentAddress: body.permanentAddress ?? null,
      desiredMoveInDate: body.desiredMoveInDate,
      desiredEndDate: body.desiredEndDate ?? null,
      occupantsCount: body.occupantsCount ?? 1,
      notes: body.notes ?? null,
      qrScanned: Boolean(body.qrScanned),
    });

    return successResponse({ application }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
