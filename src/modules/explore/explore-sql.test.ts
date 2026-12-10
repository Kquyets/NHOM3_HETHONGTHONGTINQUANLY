import { describe, expect, it, vi } from "vitest";

const limitCalls: number[] = [];
const offsetCalls: number[] = [];

const mockDb = {
  select: vi.fn(),
};

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

import { searchPublicListings } from "./explore.service";

describe("explore.service SQL query pushdown", () => {
  it("pushes LIMIT, OFFSET, and SQL facet GROUP BY aggregations down to PostgreSQL", async () => {
    limitCalls.length = 0;
    offsetCalls.length = 0;

    // 1. Public count check
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ total: 15 }]),
        }),
      })
      // 2. Filtered count check
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([{ total: 15 }]),
          }),
        }),
      })
      // 3. Paginated rows query (.limit(limit).offset(offset))
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockReturnValue({
                limit: vi.fn((l: number) => {
                  limitCalls.push(l);
                  return {
                    offset: vi.fn((o: number) => {
                      offsetCalls.push(o);
                      return Promise.resolve([
                        {
                          id: "room-sql-7",
                          propertyId: "prop-1",
                          propertyName: "Nhà trọ A",
                          propertyAddress: "Hà Nội",
                          roomNumber: "201",
                          monthlyRent: 3_500_000,
                          areaM2: "25.00",
                          status: "ready",
                          isPublicListed: true,
                          listingTitle: "Phòng 201 SQL Test",
                          listingDescription: "Mô tả",
                          city: "Hà Nội",
                          district: "Cầu Giấy",
                          ward: null,
                          address: "Cầu Giấy",
                          floor: 2,
                          furnishing: "full",
                          amenities: ["dieu_hoa"],
                          imageUrls: ["https://example.com/1.jpg"],
                          contactPhone: "0912345678",
                          contactZalo: "0912345678",
                          createdAt: new Date(),
                          updatedAt: new Date(),
                        },
                      ]);
                    }),
                  };
                }),
              }),
            }),
          }),
        }),
      })
      // 4. City facets GROUP BY
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            groupBy: vi.fn().mockResolvedValue([{ city: "Hà Nội", cnt: 15 }]),
          }),
        }),
      })
      // 5. District facets GROUP BY
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            groupBy: vi.fn().mockResolvedValue([{ district: "Cầu Giấy", cnt: 8 }]),
          }),
        }),
      })
      // 6. Price band SQL FILTER counts
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { under1m: 0, b1to2: 2, b2to3: 5, b3to5: 8, b5to7: 0, over7m: 0 },
          ]),
        }),
      });

    const result = await searchPublicListings({
      city: "Hà Nội",
      sortBy: "price_asc",
      page: 2,
      limit: 6,
    });

    expect(limitCalls).toEqual([6]);
    expect(offsetCalls).toEqual([6]);
    expect(result.total).toBe(15);
    expect(result.totalPages).toBe(3);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].listingTitle).toBe("Phòng 201 SQL Test");
    expect(result.cityCounts["Hà Nội"]).toBe(15);
    expect(result.priceBandCounts["3-5m"]).toBe(8);
  });
});
