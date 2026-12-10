import { type NextRequest } from "next/server";
import { z } from "zod";
import { AppError } from "../errors/app-error";

/**
 * Parse and validate JSON request body against a Zod schema, throwing 400 VALIDATION_ERROR on invalid input.
 */
export async function parseJsonBody<T extends z.ZodTypeAny>(
  request: NextRequest,
  schema: T,
  fallbackMessage = "Dữ liệu gửi lên không hợp lệ.",
): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", fallbackMessage, [
      { field: "body", message: "Request body phải là JSON hợp lệ." },
    ]);
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : "body",
      message: issue.message,
    }));
    const firstMsg = details[0]?.message || fallbackMessage;
    throw new AppError("VALIDATION_ERROR", firstMsg, details);
  }

  return parsed.data;
}
