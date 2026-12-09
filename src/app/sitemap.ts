import type { MetadataRoute } from "next";
import { listPublicRoomIdsForSitemap } from "../modules/explore/explore.service";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/explore`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.9,
    },
  ];

  const publicRooms = await listPublicRoomIdsForSitemap();
  const listingRoutes: MetadataRoute.Sitemap = publicRooms.map((r) => ({
    url: `${baseUrl}/explore/${r.id}`,
    lastModified: r.updatedAt,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticRoutes, ...listingRoutes];
}
