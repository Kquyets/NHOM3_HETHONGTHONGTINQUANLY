import { type NextRequest } from "next/server";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  listRecentBankWebhooks,
  reconcileBankWebhook,
} from "../../../../modules/finance/accounting.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    if (ctx.role !== "owner" && ctx.role !== "manager") {
      throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới xem được lịch sử đối soát.", []);
    }
    const logs = await listRecentBankWebhooks(20);
    return successResponse({ logs });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const configuredSecret = process.env.BANK_WEBHOOK_SECRET?.trim();
    const headerSecret = request.headers.get("x-webhook-secret")?.trim();

    if (configuredSecret) {
      if (headerSecret !== configuredSecret) {
        // Fallback: allow authenticated staff testing in-app if signed in
        const ctx = await requireAuthContext(request);
        if (ctx.role !== "owner" && ctx.role !== "manager") {
          throw new AppError("UNAUTHORIZED", "Webhook secret không hợp lệ.", []);
        }
      }
    } else {
      const ctx = await requireAuthContext(request);
      if (ctx.role !== "owner" && ctx.role !== "manager") {
        throw new AppError("FORBIDDEN", "Chỉ chủ nhà hoặc quản lý mới được gửi đối soát.", []);
      }
    }

    const body = await request.json().catch(() => ({}));
    const provider =
      typeof body?.provider === "string"
        ? body.provider
        : typeof body?.gateway === "string"
          ? body.gateway
          : "sepay";
    const transactionRef = String(
      body?.transactionRef ?? body?.referenceCode ?? body?.id ?? "",
    );
    const transferAmount = Number(body?.transferAmount ?? body?.amount ?? 0);
    const transferContent = String(body?.transferContent ?? body?.content ?? body?.description ?? "");

    const result = await reconcileBankWebhook({
      provider,
      transactionRef,
      transferAmount,
      transferContent,
      rawPayload: typeof body === "object" && body !== null ? (body as Record<string, unknown>) : undefined,
    });

    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
