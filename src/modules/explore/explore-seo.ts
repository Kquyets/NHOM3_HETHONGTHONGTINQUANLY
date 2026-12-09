import type { Metadata } from "next";
import { money } from "../../utils/format";
import type { ExploreListingItem } from "./explore.types";

export function buildListingOpenGraphMetadata(
  listing: ExploreListingItem,
  siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000",
): Metadata {
  const priceLabel = `${money.format(listing.monthlyRent)}/tháng`;
  const title = `${listing.listingTitle} — ${priceLabel}`;
  const description = `${priceLabel} • ${listing.areaM2 ? `${listing.areaM2}m² • ` : ""}${listing.district}, ${listing.city}. ${listing.listingDescription}`.slice(
    0,
    240,
  );
  const url = `${siteUrl}/explore/${listing.id}`;
  const image =
    listing.imageUrls?.[0] ||
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      type: "website",
      locale: "vi_VN",
      siteName: "HManagers",
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: listing.listingTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    other: {
      "product:price:amount": String(listing.monthlyRent),
      "product:price:currency": "VND",
      "og:price:amount": String(listing.monthlyRent),
      "og:price:currency": "VND",
    },
  };
}
