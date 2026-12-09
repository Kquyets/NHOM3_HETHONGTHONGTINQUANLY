import { and, asc, count, desc, eq, gte, ilike, lt, lte, or, sql, type SQL } from "drizzle-orm";
import { getDatabase } from "../../lib/database/client";
import { properties, rooms, utilityRates } from "../../lib/database/schema";
import { DEMO_EXPLORE_LISTINGS } from "./explore-demo-data";
import { filterInMemoryListings } from "./explore-filter";
import type {
  ExploreFilter,
  ExploreListingItem,
  ExploreSearchResult,
  FurnishingType,
} from "./explore.types";

export { filterInMemoryListings };

export function buildExploreWhereConditions(filter: ExploreFilter): SQL[] {
  const conditions: SQL[] = [
    eq(rooms.isPublicListed, true),
    eq(rooms.isArchived, false),
  ];

  if (filter.city && filter.city !== "all") {
    conditions.push(ilike(rooms.city, filter.city.trim()));
  }

  if (filter.district && filter.district !== "all") {
    conditions.push(ilike(rooms.district, filter.district.trim()));
  }

  if (filter.priceBand && filter.priceBand !== "all") {
    switch (filter.priceBand) {
      case "<1m":
        conditions.push(lt(rooms.monthlyRent, 1_000_000));
        break;
      case "1-2m":
        conditions.push(gte(rooms.monthlyRent, 1_000_000), lt(rooms.monthlyRent, 2_000_000));
        break;
      case "2-3m":
        conditions.push(gte(rooms.monthlyRent, 2_000_000), lt(rooms.monthlyRent, 3_000_000));
        break;
      case "3-5m":
        conditions.push(gte(rooms.monthlyRent, 3_000_000), lt(rooms.monthlyRent, 5_000_000));
        break;
      case "5-7m":
        conditions.push(gte(rooms.monthlyRent, 5_000_000), lt(rooms.monthlyRent, 7_000_000));
        break;
      case ">7m":
        conditions.push(gte(rooms.monthlyRent, 7_000_000));
        break;
    }
  }

  if (filter.minPrice !== undefined) {
    conditions.push(gte(rooms.monthlyRent, filter.minPrice));
  }
  if (filter.maxPrice !== undefined) {
    conditions.push(lte(rooms.monthlyRent, filter.maxPrice));
  }

  if (filter.areaBand && filter.areaBand !== "all") {
    switch (filter.areaBand) {
      case "<20":
        conditions.push(sql`COALESCE(${rooms.areaM2}, 0) < 20`);
        break;
      case "20-30":
        conditions.push(sql`COALESCE(${rooms.areaM2}, 0) >= 20 AND COALESCE(${rooms.areaM2}, 0) < 30`);
        break;
      case "30-50":
        conditions.push(sql`COALESCE(${rooms.areaM2}, 0) >= 30 AND COALESCE(${rooms.areaM2}, 0) < 50`);
        break;
      case ">50":
        conditions.push(sql`COALESCE(${rooms.areaM2}, 0) >= 50`);
        break;
    }
  }

  if (filter.minArea !== undefined) {
    conditions.push(sql`COALESCE(${rooms.areaM2}, 0) >= ${filter.minArea}`);
  }
  if (filter.maxArea !== undefined) {
    conditions.push(sql`COALESCE(${rooms.areaM2}, 0) <= ${filter.maxArea}`);
  }

  if (filter.furnishing && filter.furnishing !== "all") {
    conditions.push(eq(rooms.furnishing, filter.furnishing));
  }

  if (filter.amenities && filter.amenities.length > 0) {
    const cleanAmenities = filter.amenities.map((a) => a.trim()).filter(Boolean);
    if (cleanAmenities.length > 0) {
      const arrayParams = sql.join(
        cleanAmenities.map((a) => sql`${a}`),
        sql`, `,
      );
      conditions.push(sql`${rooms.amenities} @> ARRAY[${arrayParams}]::text[]`);
    }
  }

  if (filter.search && filter.search.trim()) {
    const pattern = `%${filter.search.trim()}%`;
    conditions.push(
      or(
        ilike(rooms.listingTitle, pattern),
        ilike(rooms.listingDescription, pattern),
        ilike(rooms.address, pattern),
        ilike(rooms.district, pattern),
        ilike(rooms.roomNumber, pattern),
        ilike(properties.name, pattern),
      )!,
    );
  }

  return conditions;
}

function getExploreOrderBy(sortBy: ExploreFilter["sortBy"]) {
  switch (sortBy) {
    case "price_asc":
      return asc(rooms.monthlyRent);
    case "price_desc":
      return desc(rooms.monthlyRent);
    case "area_desc":
      return desc(rooms.areaM2);
    case "newest":
    default:
      return desc(rooms.createdAt);
  }
}

/**
 * Search public listings via indexed PostgreSQL queries (SQL WHERE, GROUP BY facets, LIMIT/OFFSET pagination)
 * without loading the full table into memory. Falls back to demo dataset if no public DB rows exist.
 */
export async function searchPublicListings(filter: ExploreFilter): Promise<ExploreSearchResult> {
  const page = Math.max(1, filter.page || 1);
  const limit = Math.min(50, Math.max(1, filter.limit || 12));

  try {
    const db = getDatabase();

    // Fast check if database has any public listed rooms
    const [publicCountRow] = await db
      .select({ total: count() })
      .from(rooms)
      .where(and(eq(rooms.isPublicListed, true), eq(rooms.isArchived, false)));

    if (!publicCountRow || Number(publicCountRow.total) === 0) {
      return filterInMemoryListings(DEMO_EXPLORE_LISTINGS, filter);
    }

    const whereConditions = buildExploreWhereConditions(filter);
    const whereClause = and(...whereConditions);

    const [filteredCountRow] = await db
      .select({ total: count() })
      .from(rooms)
      .innerJoin(properties, eq(rooms.propertyId, properties.id))
      .where(whereClause);

    const total = Number(filteredCountRow?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;

    const rows = await db
      .select({
        id: rooms.id,
        propertyId: rooms.propertyId,
        propertyName: properties.name,
        propertyAddress: properties.address,
        roomNumber: rooms.roomNumber,
        monthlyRent: rooms.monthlyRent,
        areaM2: rooms.areaM2,
        status: rooms.status,
        isPublicListed: rooms.isPublicListed,
        listingTitle: rooms.listingTitle,
        listingDescription: rooms.listingDescription,
        city: rooms.city,
        district: rooms.district,
        ward: rooms.ward,
        address: rooms.address,
        floor: rooms.floor,
        furnishing: rooms.furnishing,
        amenities: rooms.amenities,
        imageUrls: rooms.imageUrls,
        contactPhone: rooms.contactPhone,
        contactZalo: rooms.contactZalo,
        createdAt: rooms.createdAt,
        updatedAt: rooms.updatedAt,
      })
      .from(rooms)
      .innerJoin(properties, eq(rooms.propertyId, properties.id))
      .where(whereClause)
      .orderBy(getExploreOrderBy(filter.sortBy))
      .limit(limit)
      .offset(offset);

    // SQL-aggregated facet counts without loading row payloads
    const cityFacetRows = await db
      .select({
        city: sql<string>`COALESCE(${rooms.city}, 'Hà Nội')`,
        cnt: count(),
      })
      .from(rooms)
      .where(and(eq(rooms.isPublicListed, true), eq(rooms.isArchived, false)))
      .groupBy(sql`COALESCE(${rooms.city}, 'Hà Nội')`);

    const districtConditions = [eq(rooms.isPublicListed, true), eq(rooms.isArchived, false)];
    if (filter.city && filter.city !== "all") {
      districtConditions.push(ilike(rooms.city, filter.city.trim()));
    }
    const districtFacetRows = await db
      .select({
        district: sql<string>`COALESCE(${rooms.district}, 'Cầu Giấy')`,
        cnt: count(),
      })
      .from(rooms)
      .where(and(...districtConditions))
      .groupBy(sql`COALESCE(${rooms.district}, 'Cầu Giấy')`);

    const [priceFacetRow] = await db
      .select({
        under1m: sql<number>`COUNT(*) FILTER (WHERE ${rooms.monthlyRent} < 1000000)`,
        b1to2: sql<number>`COUNT(*) FILTER (WHERE ${rooms.monthlyRent} >= 1000000 AND ${rooms.monthlyRent} < 2000000)`,
        b2to3: sql<number>`COUNT(*) FILTER (WHERE ${rooms.monthlyRent} >= 2000000 AND ${rooms.monthlyRent} < 3000000)`,
        b3to5: sql<number>`COUNT(*) FILTER (WHERE ${rooms.monthlyRent} >= 3000000 AND ${rooms.monthlyRent} < 5000000)`,
        b5to7: sql<number>`COUNT(*) FILTER (WHERE ${rooms.monthlyRent} >= 5000000 AND ${rooms.monthlyRent} < 7000000)`,
        over7m: sql<number>`COUNT(*) FILTER (WHERE ${rooms.monthlyRent} >= 7000000)`,
      })
      .from(rooms)
      .where(and(eq(rooms.isPublicListed, true), eq(rooms.isArchived, false)));

    const cityCounts: Record<string, number> = {};
    for (const r of cityFacetRows) cityCounts[r.city] = Number(r.cnt);

    const districtCounts: Record<string, number> = {};
    for (const r of districtFacetRows) districtCounts[r.district] = Number(r.cnt);

    const priceBandCounts: Record<string, number> = {
      "<1m": Number(priceFacetRow?.under1m ?? 0),
      "1-2m": Number(priceFacetRow?.b1to2 ?? 0),
      "2-3m": Number(priceFacetRow?.b2to3 ?? 0),
      "3-5m": Number(priceFacetRow?.b3to5 ?? 0),
      "5-7m": Number(priceFacetRow?.b5to7 ?? 0),
      ">7m": Number(priceFacetRow?.over7m ?? 0),
    };

    const items: ExploreListingItem[] = rows.map((r) => ({
      id: r.id,
      propertyId: r.propertyId,
      propertyName: r.propertyName,
      roomNumber: r.roomNumber,
      monthlyRent: r.monthlyRent,
      areaM2: r.areaM2 ? Number(r.areaM2) : null,
      status: r.status,
      isPublicListed: r.isPublicListed,
      listingTitle: r.listingTitle || `Phòng ${r.roomNumber} - ${r.propertyName}`,
      listingDescription:
        r.listingDescription || "Phòng trọ cho thuê sạch đẹp, liên hệ ngay để xem phòng trực tiếp.",
      city: r.city || "Hà Nội",
      district: r.district || "Cầu Giấy",
      ward: r.ward || null,
      address: r.address || r.propertyAddress || `${r.district || "Trung tâm"}, ${r.city || "Hà Nội"}`,
      floor: r.floor ?? null,
      furnishing: (r.furnishing as FurnishingType) || "basic",
      amenities: r.amenities || ["ve_sinh_khep_kin", "gio_tu_do"],
      imageUrls:
        r.imageUrls && r.imageUrls.length > 0
          ? r.imageUrls
          : [
              "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
            ],
      contactPhone: r.contactPhone || "0982345678",
      contactZalo: r.contactZalo || r.contactPhone || "0982345678",
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : new Date().toISOString(),
    }));

    return {
      items,
      total,
      page,
      limit,
      totalPages,
      cityCounts,
      districtCounts,
      priceBandCounts,
    };
  } catch {
    return filterInMemoryListings(DEMO_EXPLORE_LISTINGS, filter);
  }
}

/**
 * Get single public listing detail
 */
export async function getPublicListingDetail(
  listingId: string,
): Promise<ExploreListingItem | null> {
  try {
    const db = getDatabase();
    const [row] = await db
      .select({
        id: rooms.id,
        propertyId: rooms.propertyId,
        propertyName: properties.name,
        propertyAddress: properties.address,
        roomNumber: rooms.roomNumber,
        monthlyRent: rooms.monthlyRent,
        areaM2: rooms.areaM2,
        status: rooms.status,
        isPublicListed: rooms.isPublicListed,
        listingTitle: rooms.listingTitle,
        listingDescription: rooms.listingDescription,
        city: rooms.city,
        district: rooms.district,
        ward: rooms.ward,
        address: rooms.address,
        floor: rooms.floor,
        furnishing: rooms.furnishing,
        amenities: rooms.amenities,
        imageUrls: rooms.imageUrls,
        contactPhone: rooms.contactPhone,
        contactZalo: rooms.contactZalo,
        createdAt: rooms.createdAt,
        updatedAt: rooms.updatedAt,
      })
      .from(rooms)
      .innerJoin(properties, eq(rooms.propertyId, properties.id))
      .where(and(eq(rooms.id, listingId), eq(rooms.isPublicListed, true)))
      .limit(1);

    if (row) {
      let electricityRate: number | undefined;
      let waterRate: number | undefined;

      try {
        const rates = await db
          .select({
            utilityType: utilityRates.utilityType,
            unitPrice: utilityRates.unitPrice,
          })
          .from(utilityRates)
          .where(eq(utilityRates.propertyId, row.propertyId));

        for (const rate of rates) {
          if (rate.utilityType === "electricity") electricityRate = rate.unitPrice;
          if (rate.utilityType === "water") waterRate = rate.unitPrice;
        }
      } catch {
        // utility rates lookup optional
      }

      return {
        id: row.id,
        propertyId: row.propertyId,
        propertyName: row.propertyName,
        roomNumber: row.roomNumber,
        monthlyRent: row.monthlyRent,
        areaM2: row.areaM2 ? Number(row.areaM2) : null,
        status: row.status,
        isPublicListed: row.isPublicListed,
        listingTitle: row.listingTitle || `Phòng ${row.roomNumber} - ${row.propertyName}`,
        listingDescription: row.listingDescription || "Phòng trọ cho thuê sạch đẹp, an ninh.",
        city: row.city || "Hà Nội",
        district: row.district || "Cầu Giấy",
        ward: row.ward || null,
        address: row.address || row.propertyAddress || `${row.district}, ${row.city}`,
        floor: row.floor ?? null,
        furnishing: (row.furnishing as FurnishingType) || "basic",
        amenities: row.amenities || ["ve_sinh_khep_kin", "gio_tu_do"],
        imageUrls:
          row.imageUrls && row.imageUrls.length > 0
            ? row.imageUrls
            : [
                "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
              ],
        contactPhone: row.contactPhone || "0982345678",
        contactZalo: row.contactZalo || row.contactPhone || "0982345678",
        electricityRate,
        waterRate,
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : new Date().toISOString(),
      };
    }
  } catch {
    // Fallback to demo items
  }

  const demoMatch = DEMO_EXPLORE_LISTINGS.find((i) => i.id === listingId);
  return demoMatch ?? null;
}

export async function listPublicRoomIdsForSitemap(): Promise<
  Array<{ id: string; updatedAt: Date }>
> {
  try {
    const db = getDatabase();
    const rows = await db
      .select({ id: rooms.id, updatedAt: rooms.updatedAt })
      .from(rooms)
      .where(and(eq(rooms.isPublicListed, true), eq(rooms.isArchived, false)))
      .orderBy(desc(rooms.updatedAt))
      .limit(500);
    if (Array.isArray(rows) && rows.length > 0) {
      return rows;
    }
  } catch {
    // fallback to demo IDs
  }

  return DEMO_EXPLORE_LISTINGS.map((d) => ({
    id: d.id,
    updatedAt: new Date(d.updatedAt),
  }));
}
