import { describe, expect, it } from "vitest";
import { roomPatchSchema } from "./room.validation";

describe("roomPatchSchema", () => {
  it("accepts valid partial room updates", () => {
    const parsed = roomPatchSchema.parse({
      roomNumber: "102",
      monthlyRent: 3_500_000,
      isPublicListed: true,
      amenities: ["Wifi", "Máy lạnh"],
    });
    expect(parsed.roomNumber).toBe("102");
    expect(parsed.monthlyRent).toBe(3_500_000);
  });

  it("rejects empty patch payloads or unknown fields", () => {
    expect(() => roomPatchSchema.parse({})).toThrow();
    expect(() => roomPatchSchema.parse({ monthlyRent: -100 })).toThrow();
    expect(() => roomPatchSchema.parse({ unknownField: true })).toThrow();
  });
});
