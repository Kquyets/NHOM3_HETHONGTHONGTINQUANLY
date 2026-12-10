"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { MagnifyingGlass, MapPin, Plus, SlidersHorizontal, X } from "@phosphor-icons/react";
import type { ExploreFilter, FurnishingType } from "../../modules/explore/explore.types";
import { POPULAR_AMENITIES } from "../../modules/explore/explore.types";

const PRICE_CHIPS = [
  { id: "all", label: "Tất cả giá" },
  { id: "<1m", label: "Dưới 1 triệu" },
  { id: "1-2m", label: "1 - 2 triệu" },
  { id: "2-3m", label: "2 - 3 triệu" },
  { id: "3-5m", label: "3 - 5 triệu" },
  { id: "5-7m", label: "5 - 7 triệu" },
  { id: ">7m", label: "Trên 7 triệu" },
] as const;

const AREA_OPTIONS = [
  { id: "all", label: "Tất cả diện tích" },
  { id: "<20", label: "Dưới 20 m²" },
  { id: "20-30", label: "20 - 30 m²" },
  { id: "30-50", label: "30 - 50 m²" },
  { id: ">50", label: "Trên 50 m²" },
] as const;

type ExploreFiltersBarProps = {
  isAuthenticated: boolean;
  city: string;
  district: string;
  availableDistricts: string[];
  priceBand: string;
  areaBand: string;
  furnishing: FurnishingType | "all";
  selectedAmenities: string[];
  searchTerm: string;
  sortBy: ExploreFilter["sortBy"];
  showAdvancedFilters: boolean;
  hasActiveFilters: boolean;
  onCityChange: (city: string) => void;
  onDistrictChange: (district: string) => void;
  onPriceBandChange: (band: string) => void;
  onAreaBandChange: (band: string) => void;
  onFurnishingChange: (furnishing: FurnishingType | "all") => void;
  onToggleAmenity: (amenityId: string) => void;
  onSearchChange: (term: string) => void;
  onSortChange: (sortBy: ExploreFilter["sortBy"]) => void;
  onToggleAdvanced: () => void;
  onResetFilters: () => void;
};

export function ExploreFiltersBar({
  isAuthenticated,
  city,
  district,
  availableDistricts,
  priceBand,
  areaBand,
  furnishing,
  selectedAmenities,
  searchTerm,
  sortBy,
  showAdvancedFilters,
  hasActiveFilters,
  onCityChange,
  onDistrictChange,
  onPriceBandChange,
  onAreaBandChange,
  onFurnishingChange,
  onToggleAmenity,
  onSearchChange,
  onSortChange,
  onToggleAdvanced,
  onResetFilters,
}: ExploreFiltersBarProps) {
  return (
    <>
      <section
        style={{
          background: "linear-gradient(135deg, rgba(249, 115, 22, 0.08) 0%, rgba(234, 88, 12, 0.02) 100%)",
          borderRadius: "var(--radius-lg, 16px)",
          padding: "24px 20px",
          marginBottom: 20,
          border: "1px solid rgba(249, 115, 22, 0.2)",
        }}
      >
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
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {["Hà Nội", "TP. Hồ Chí Minh", "all"].map((c) => {
              const label = c === "all" ? "Toàn quốc" : c;
              const isSelected = city === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onCityChange(c)}
                  style={{
                    padding: "7px 16px",
                    borderRadius: 99,
                    fontSize: 14,
                    fontWeight: isSelected ? 700 : 500,
                    backgroundColor: isSelected ? "#ea580c" : "var(--color-bg-panel, #ffffff)",
                    color: isSelected ? "#ffffff" : "var(--color-fg-1)",
                    border: isSelected ? "1px solid #ea580c" : "1px solid var(--color-border)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    boxShadow: isSelected ? "0 2px 8px rgba(234, 88, 12, 0.25)" : "none",
                    transition: "all 0.15s ease",
                  }}
                >
                  <MapPin size={15} weight={isSelected ? "fill" : "regular"} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <Link
            href={isAuthenticated ? "/properties" : "/login?redirect=/properties"}
            style={{
              padding: "8px 18px",
              borderRadius: 99,
              fontSize: 14,
              fontWeight: 700,
              backgroundColor: "#ea580c",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              textDecoration: "none",
              boxShadow: "0 3px 12px rgba(234, 88, 12, 0.35)",
            }}
          >
            <Plus size={16} weight="bold" />
            <span>ĐĂNG TIN PHÒNG TRỌ</span>
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: availableDistricts.length > 0 ? "1fr 220px auto" : "1fr auto",
            gap: 10,
            alignItems: "center",
          }}
        >
          <div style={{ position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--color-fg-3)",
                pointerEvents: "none",
                display: "flex",
              }}
            >
              <MagnifyingGlass size={18} />
            </span>
            <input
              type="text"
              className="form-control"
              style={{
                paddingLeft: 42,
                paddingRight: searchTerm ? 36 : 14,
                height: 44,
                fontSize: 14,
                backgroundColor: "var(--color-bg-panel, #ffffff)",
                borderRadius: 10,
              }}
              placeholder="Tìm theo đường, phường, quận, tên tòa nhà (VD: Dịch Vọng Hậu, Chùa Láng...)"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                style={{
                  position: "absolute",
                  right: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "var(--color-fg-3)",
                  cursor: "pointer",
                  padding: 0,
                }}
                aria-label="Xóa từ khóa"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {availableDistricts.length > 0 && (
            <select
              className="form-control"
              style={{
                height: 44,
                fontSize: 14,
                backgroundColor: "var(--color-bg-panel, #ffffff)",
                borderRadius: 10,
                cursor: "pointer",
              }}
              value={district}
              onChange={(e) => onDistrictChange(e.target.value)}
            >
              <option value="all">Tất cả Quận / Huyện</option>
              {availableDistricts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            className={`btn-secondary ${showAdvancedFilters ? "active" : ""}`}
            style={{
              height: 44,
              padding: "0 16px",
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontWeight: 600,
              fontSize: 14,
            }}
            onClick={onToggleAdvanced}
          >
            <SlidersHorizontal size={17} />
            <span>Bộ lọc nâng cao</span>
            {hasActiveFilters && (
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  backgroundColor: "#ea580c",
                }}
              />
            )}
          </button>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            overflowX: "auto",
            paddingTop: 14,
            marginTop: 10,
            borderTop: "1px solid rgba(0,0,0,0.06)",
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-fg-3)", whiteSpace: "nowrap" }}>
            Khoảng giá:
          </span>
          {PRICE_CHIPS.map((chip) => {
            const isActive = priceBand === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => onPriceBandChange(chip.id)}
                style={{
                  padding: "5px 12px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: isActive ? 700 : 500,
                  backgroundColor: isActive ? "#fee2e2" : "var(--color-bg-panel, #ffffff)",
                  color: isActive ? "#dc2626" : "var(--color-fg-2)",
                  border: isActive ? "1px solid #f87171" : "1px solid var(--color-border)",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all 0.15s ease",
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      <AnimatePresence>
        {showAdvancedFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            style={{
              backgroundColor: "var(--color-bg-panel, #ffffff)",
              borderRadius: "var(--radius-md, 12px)",
              border: "1px solid var(--color-border)",
              padding: "20px",
              marginBottom: 20,
              overflow: "hidden",
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "var(--color-fg-2)", display: "block", marginBottom: 6 }}>
                  Diện tích phòng
                </label>
                <select
                  className="form-control"
                  value={areaBand}
                  onChange={(e) => onAreaBandChange(e.target.value)}
                >
                  {AREA_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "var(--color-fg-2)", display: "block", marginBottom: 6 }}>
                  Tình trạng nội thất
                </label>
                <select
                  className="form-control"
                  value={furnishing}
                  onChange={(e) => onFurnishingChange(e.target.value as FurnishingType | "all")}
                >
                  <option value="all">Tất cả nội thất</option>
                  <option value="full">Đầy đủ nội thất</option>
                  <option value="basic">Nội thất cơ bản</option>
                  <option value="empty">Nhà trống</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "var(--color-fg-2)", display: "block", marginBottom: 6 }}>
                  Sắp xếp theo
                </label>
                <select
                  className="form-control"
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value as ExploreFilter["sortBy"])}
                >
                  <option value="newest">Mới nhất</option>
                  <option value="price_asc">Giá thấp đến cao</option>
                  <option value="price_desc">Giá cao đến thấp</option>
                  <option value="area_desc">Diện tích lớn nhất</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: "var(--color-fg-2)", display: "block", marginBottom: 8 }}>
                Tiện ích nổi bật (chọn để lọc)
              </label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {POPULAR_AMENITIES.map((amenity) => {
                  const isSelected = selectedAmenities.includes(amenity.id);
                  return (
                    <button
                      key={amenity.id}
                      type="button"
                      onClick={() => onToggleAmenity(amenity.id)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: isSelected ? 600 : 500,
                        backgroundColor: isSelected ? "rgba(16, 185, 129, 0.15)" : "var(--color-bg-subtle, rgba(0,0,0,0.03))",
                        color: isSelected ? "#059669" : "var(--color-fg-2)",
                        border: isSelected ? "1px solid #10b981" : "1px solid var(--color-border)",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span>{amenity.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {hasActiveFilters && (
              <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: 13, color: "#dc2626", display: "flex", alignItems: "center", gap: 5 }}
                  onClick={onResetFilters}
                >
                  <X size={14} />
                  <span>Xóa toàn bộ bộ lọc</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
