import { getVapidConfig } from "../../../../modules/notifications/push.service";
import { successResponse } from "../../../../utils/api-response";

// GET /api/push/vapid-public-key
export async function GET(): Promise<Response> {
  const { publicKey } = getVapidConfig();
  return successResponse({ publicKey });
}
