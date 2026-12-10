import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import { listProperties } from "../../../../modules/properties/property.service";
import { listRooms } from "../../../../modules/rooms/room.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const properties = await listProperties(ctx.userId, ctx.role);
    const summaries = await Promise.all(
      properties.map(async (property) => {
        const rooms = await listRooms(ctx.userId, ctx.role, property.id);
        return {
          property,
          rooms,
          roomCount: rooms.length,
          occupiedCount: rooms.filter((room) => room.status === "ready").length,
        };
      }),
    );
    return successResponse({
      propertyCount: properties.length,
      roomCount: summaries.reduce((sum, summary) => sum + summary.roomCount, 0),
      occupiedCount: summaries.reduce((sum, summary) => sum + summary.occupiedCount, 0),
      properties: summaries,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
