import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppHeader } from "../../../components/layout/app-header";
import { ExploreRoomDetailClient } from "../../../components/explore/explore-room-detail-client";
import { buildListingOpenGraphMetadata } from "../../../modules/explore/explore-seo";
import { getPublicListingDetail } from "../../../modules/explore/explore.service";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ roomId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { roomId } = await params;
  const listing = await getPublicListingDetail(roomId);
  if (!listing) {
    return {
      title: "Không tìm thấy phòng | HManagers",
    };
  }
  return buildListingOpenGraphMetadata(listing);
}

export default async function ExploreRoomDetailPage({ params }: Props) {
  const { roomId } = await params;
  const listing = await getPublicListingDetail(roomId);

  if (!listing) {
    notFound();
  }

  return (
    <div className="app-shell">
      <AppHeader />
      <ExploreRoomDetailClient listing={listing} />
    </div>
  );
}
