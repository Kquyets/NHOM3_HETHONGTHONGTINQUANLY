"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { AnimatePresence } from "motion/react";
import { ArrowsDownUp, Buildings } from "@phosphor-icons/react";
import { ExploreFiltersBar } from "../../components/explore/explore-filters-bar";
import { RoomCard } from "../../components/explore/room-card";
import { RoomDetailModal } from "../../components/explore/room-detail-modal";
import { AppHeader } from "../../components/layout/app-header";
import { apiClient } from "../../lib/api-client";
import { useAuth } from "../../lib/auth-context";
import { DEMO_EXPLORE_LISTINGS } from "../../modules/explore/explore-demo-data";
import { filterInMemoryListings } from "../../modules/explore/explore-filter";
import type {
  ExploreFilter,
  ExploreListingItem,
  ExploreSearchResult,
  FurnishingType,
} from "../../modules/explore/explore.types";
import { VIETNAM_CITIES } from "../../modules/explore/explore.types";

export default function ExplorePage() {
  const { user } = useAuth();
  const [, startTransition] = useTransition();

  const [city, setCity] = useState<string>("Hà Nội");
  const [district, setDistrict] = useState<string>("all");
  const [priceBand, setPriceBand] = useState<string>("all");
  const [areaBand, setAreaBand] = useState<string>("all");
  const [furnishing, setFurnishing] = useState<FurnishingType | "all">("all");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortBy, setSortBy] = useState<ExploreFilter["sortBy"]>("newest");
  const [page, setPage] = useState<number>(1);

  const [results, setResults] = useState<ExploreSearchResult>(() =>
    filterInMemoryListings(DEMO_EXPLORE_LISTINGS, { city: "Hà Nội" }),
  );
  const [loading, setLoading] = useState(false);
  const [selectedListing, setSelectedListing] = useState<ExploreListingItem | null>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const availableDistricts =
    city && city !== "all" && VIETNAM_CITIES[city] ? VIETNAM_CITIES[city] : [];

  const fetchListings = useCallback(async () => {
    setLoading(true);
    const localFilter: ExploreFilter = {
      city: city !== "all" ? city : undefined,
      district: district !== "all" ? district : undefined,
      priceBand: priceBand !== "all" ? (priceBand as ExploreFilter["priceBand"]) : undefined,
      areaBand: areaBand !== "all" ? (areaBand as ExploreFilter["areaBand"]) : undefined,
      furnishing: furnishing !== "all" ? furnishing : undefined,
      amenities: selectedAmenities.length > 0 ? selectedAmenities : undefined,
      search: searchTerm,
      sortBy,
      page,
      limit: 12,
    };

    try {
      const params = new URLSearchParams();
      if (city && city !== "all") params.set("city", city);
      if (district && district !== "all") params.set("district", district);
      if (priceBand && priceBand !== "all") params.set("priceBand", priceBand);
      if (areaBand && areaBand !== "all") params.set("areaBand", areaBand);
      if (furnishing && furnishing !== "all") params.set("furnishing", furnishing);
      if (selectedAmenities.length > 0) params.set("amenities", selectedAmenities.join(","));
      if (searchTerm.trim()) params.set("search", searchTerm.trim());
      if (sortBy) params.set("sortBy", sortBy);
      params.set("page", String(page));
      params.set("limit", "12");

      const res = await apiClient<ExploreSearchResult>(`/api/explore?${params.toString()}`);
      setResults(res && res.items ? res : filterInMemoryListings(DEMO_EXPLORE_LISTINGS, localFilter));
    } catch {
      setResults(filterInMemoryListings(DEMO_EXPLORE_LISTINGS, localFilter));
    } finally {
      setLoading(false);
    }
  }, [city, district, priceBand, areaBand, furnishing, selectedAmenities, searchTerm, sortBy, page]);

  useEffect(() => {
    startTransition(() => {
      void fetchListings();
    });
  }, [fetchListings]);

  const handleResetFilters = () => {
    setDistrict("all");
    setPriceBand("all");
    setAreaBand("all");
    setFurnishing("all");
    setSelectedAmenities([]);
    setSearchTerm("");
    setSortBy("newest");
    setPage(1);
  };

  const hasActiveFilters =
    district !== "all" ||
    priceBand !== "all" ||
    areaBand !== "all" ||
    furnishing !== "all" ||
    selectedAmenities.length > 0 ||
    searchTerm.trim().length > 0;

  return (
    <div className="app-shell" style={{ minHeight: "100vh", backgroundColor: "var(--color-bg-base)" }}>
      <AppHeader />

      <main className="main-container" style={{ maxWidth: 1280, margin: "0 auto", padding: "20px 16px" }}>
        <ExploreFiltersBar
          isAuthenticated={Boolean(user)}
          city={city}
          district={district}
          availableDistricts={availableDistricts}
          priceBand={priceBand}
          areaBand={areaBand}
          furnishing={furnishing}
          selectedAmenities={selectedAmenities}
          searchTerm={searchTerm}
          sortBy={sortBy}
          showAdvancedFilters={showAdvancedFilters}
          hasActiveFilters={hasActiveFilters}
          onCityChange={(c) => {
            setCity(c);
            setDistrict("all");
            setPage(1);
          }}
          onDistrictChange={(d) => {
            setDistrict(d);
            setPage(1);
          }}
          onPriceBandChange={(b) => {
            setPriceBand(b);
            setPage(1);
          }}
          onAreaBandChange={(a) => {
            setAreaBand(a);
            setPage(1);
          }}
          onFurnishingChange={(f) => {
            setFurnishing(f);
            setPage(1);
          }}
          onToggleAmenity={(id) => {
            setSelectedAmenities((prev) =>
              prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
            );
            setPage(1);
          }}
          onSearchChange={(term) => {
            setSearchTerm(term);
            setPage(1);
          }}
          onSortChange={setSortBy}
          onToggleAdvanced={() => setShowAdvancedFilters((prev) => !prev)}
          onResetFilters={handleResetFilters}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "var(--text-lg, 18px)",
                fontWeight: 700,
                color: "var(--color-fg-1)",
                margin: 0,
              }}
            >
              Cho thuê phòng trọ {city !== "all" ? city : "toàn quốc"}
              {district !== "all" ? `, Quận ${district}` : ""}
            </h2>
            <p style={{ fontSize: 13, color: "var(--color-fg-3)", margin: "4px 0 0 0" }}>
              Hiện có <strong style={{ color: "var(--color-fg-1)" }}>{results.total}</strong> phòng trọ phù hợp tiêu chí
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 13, color: "var(--color-fg-3)", display: "flex", alignItems: "center", gap: 4 }}>
              <ArrowsDownUp size={14} /> Sắp xếp:
            </span>
            <select
              className="form-control"
              style={{ height: 34, fontSize: 13, width: "auto" }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ExploreFilter["sortBy"])}
            >
              <option value="newest">Mới nhất</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
              <option value="area_desc">Diện tích lớn nhất</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton" style={{ height: 340, borderRadius: "var(--radius-md, 12px)" }} />
            ))}
          </div>
        ) : results.items.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "60px 20px",
              backgroundColor: "var(--color-bg-panel, #ffffff)",
              borderRadius: "var(--radius-lg, 16px)",
              border: "1px dashed var(--color-border)",
            }}
          >
            <Buildings size={48} style={{ color: "var(--color-fg-3)", margin: "0 auto 12px" }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
              Không tìm thấy phòng trọ nào phù hợp
            </h3>
            <p style={{ fontSize: 14, color: "var(--color-fg-3)", maxWidth: 440, margin: "0 auto 16px" }}>
              Hãy thử bỏ bớt một số điều kiện lọc (khoảng giá, diện tích hoặc tiện ích) để xem nhiều kết quả hơn.
            </p>
            <button type="button" className="btn-primary" onClick={handleResetFilters}>
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
            {results.items.map((listing) => (
              <RoomCard
                key={listing.id}
                listing={listing}
                onSelect={() => setSelectedListing(listing)}
              />
            ))}
          </div>
        )}

        {results.totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 32 }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              style={{ padding: "6px 14px", fontSize: 13 }}
            >
              Trang trước
            </button>
            <span style={{ fontSize: 13, color: "var(--color-fg-2)", padding: "0 8px" }}>
              Trang <strong>{page}</strong> / {results.totalPages}
            </span>
            <button
              type="button"
              className="btn-secondary"
              disabled={page >= results.totalPages}
              onClick={() => {
                setPage((p) => Math.min(results.totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              style={{ padding: "6px 14px", fontSize: 13 }}
            >
              Trang sau
            </button>
          </div>
        )}
      </main>

      <AnimatePresence>
        {selectedListing && (
          <RoomDetailModal listing={selectedListing} onClose={() => setSelectedListing(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
