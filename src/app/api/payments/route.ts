import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthContext } from "../../../lib/auth/with-auth";
import { addPayment, getInvoice } from "../../../modules/invoices/invoice.service";
import { errorResponse, successResponse } from "../../../utils/api-response";
import { parseJson } from "../../../utils/parse-json";
import { requiredQuery } from "../../../utils/request-query";

const paymentInputSchema = z.strictObject({
  invoiceId: z.uuid(),
  amount: z.number().int().positive().max(2_000_000_000),
  method: z.enum(["cash", "bank_transfer", "other"]),
  reference: z.string().trim().max(120).optional(),
  note: z.string().trim().max(500).optional(),
});

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const invoice = await getInvoice(ctx.userId, ctx.role, requiredQuery(request, "invoiceId"));
    return successResponse(invoice.payments);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const input = await parseJson(request, paymentInputSchema);
    const payment = await addPayment(ctx.userId, ctx.role, input.invoiceId, {
      amount: input.amount,
      method: input.method,
      reference: input.reference ?? null,
      note: input.note ?? null,
    });
    return successResponse(payment, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
