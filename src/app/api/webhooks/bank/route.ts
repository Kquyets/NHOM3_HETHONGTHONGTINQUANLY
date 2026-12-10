import { type NextRequest } from "next/server";
import { z } from "zod";
import { AppError } from "../../../../errors/app-error";
import { requireAuthContext } from "../../../../lib/auth/with-auth";
import {
  listRecentBankWebhooks,
  reconcileBankWebhook,
} from "../../../../modules/finance/accounting.service";
import { errorResponse, successResponse } from "../../../../utils/api-response";
import { parseJsonBody } from "../../../../utils/validation";

const BankWebhookSchema = z
  .object({
    provider: z.string().optional(),
    gateway: z.string().optional(),
    transactionRef: z.union([z.string(), z.number()]).optional(),
    referenceCode: z.union([z.string(), z.number()]).optional(),
    id: z.union([z.string(), z.number()]).optional(),
    transferAmount: z.coerce.number().positive("Số tiền chuyển khoản phải > 0.").optional(),
    amount: z.coerce.number().positive("Số tiền chuyển khoản phải > 0.").optional(),
    transferContent: z.string().optional(),
    content: z.string().optional(),
    description: z.string().optional(),
  })
  .passthrough();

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

    const body = await parseJsonBody(request, BankWebhookSchema, "Payload webhook ngân hàng không hợp lệ.");
    const provider = body.provider || body.gateway || "sepay";
    const transactionRef = String(
      body.transactionRef ?? body.referenceCode ?? body.id ?? "",
    );
    const transferAmount = Number(body.transferAmount ?? body.amount ?? 0);
    const transferContent = body.transferContent ?? body.content ?? body.description ?? "";

    const result = await reconcileBankWebhook({
      provider,
      transactionRef,
      transferAmount,
      transferContent,
      rawPayload: body as Record<string, unknown>,
    });

    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
