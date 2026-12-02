import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  deleteRoomById,
  getRoomById,
  updateRoomById,
} from "../../../../modules/rooms/room.service";
import { roomPatchSchema } from "../../../../modules/rooms/room.validation";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJson } from "../../../../utils/parse-json";

type RouteContext = { params: Promise<{ roomId: string }> };

export async function GET(request: NextRequest, { params }: RouteContext): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    return successResponse(await getRoomById(ctx.userId, ctx.role, (await params).roomId));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const body = await parseJson(request, roomPatchSchema);
    return successResponse(await updateRoomById(ctx.userId, ctx.role, (await params).roomId, body));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    await deleteRoomById(ctx.userId, ctx.role, (await params).roomId);
    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
