import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { z } from "zod";
import { parseJsonBody } from "./validation";

describe("parseJsonBody Zod validation helper", () => {
  const SampleSchema = z.object({
    name: z.string().min(2, "Tên phải có ít nhất 2 ký tự."),
    amount: z.number().int().positive("Số tiền phải > 0."),
  });

  it("parses valid JSON payloads cleanly", async () => {
    const req = new NextRequest("http://localhost/api/test", {
      method: "POST",
      body: JSON.stringify({ name: "Phòng 101", amount: 3500000 }),
    });
    const parsed = await parseJsonBody(req, SampleSchema);
    expect(parsed).toEqual({ name: "Phòng 101", amount: 3500000 });
  });

  it("throws 400 VALIDATION_ERROR on malformed JSON or failed Zod schema", async () => {
    const badJson = new NextRequest("http://localhost/api/test", {
      method: "POST",
      body: "{bad-json",
    });
    await expect(parseJsonBody(badJson, SampleSchema)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });

    const invalidFields = new NextRequest("http://localhost/api/test", {
      method: "POST",
      body: JSON.stringify({ name: "A", amount: -5 }),
    });
    await expect(parseJsonBody(invalidFields, SampleSchema)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Tên phải có ít nhất 2 ký tự.",
    });
  });
});
