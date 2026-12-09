import { type NextRequest } from "next/server";
import { requireAuthContext } from "../../../../../lib/auth/with-auth";
import { generateContractPdf } from "../../../../../modules/contracts/contract-pdf.service";
import { errorResponse } from "../../../../../utils/api-response";

type Params = { params: Promise<{ contractId: string }> };

// GET /api/contracts/[contractId]/pdf
export async function GET(request: NextRequest, { params }: Params): Promise<Response> {
  try {
    const ctx = await requireAuthContext(request);
    const { contractId } = await params;
    const { pdfBytes, filename } = await generateContractPdf(ctx.userId, ctx.role, contractId);

    return new Response(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
