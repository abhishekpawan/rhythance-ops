import { Search, X } from "lucide-react";
import {
  EMPLOYMENT_TYPES,
  POSITION_CATEGORIES,
} from "../../../constants/formOptions";
import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";
import type { createJobSeekerPositionsSkeletons } from "./createJobSeekerPositionsSkeletons";
import type { createJobSeekerPositionsHelpers } from "./createJobSeekerPositionsHelpers";

export function PositionsFilterPanel(
  props: Pick<
    ReturnType<typeof useJobSeekerPositionsState>,
    "loading" | "t" | "filters"
  > &
    Pick<
      ReturnType<typeof createJobSeekerPositionsSkeletons>,
      "SkeletonFilterPanel"
    > &
    Pick<
      ReturnType<typeof createJobSeekerPositionsHelpers>,
      "handleFilterChange" | "clearFilters"
    >
) {
  const {
    SkeletonFilterPanel,
    clearFilters,
    filters,
    handleFilterChange,
    loading,
    t,
  } = props;
  return (
    <>
      {/* Filter Panel */}
      {loading ? (
        <SkeletonFilterPanel />
      ) : (
        <div className="jsp-filter-panel">
          <div className="jsp-filter-row">
            <div className="jsp-filter-group">
              <label>{t("jobSeekerPositions.filters.search")}</label>
              <div className="jsp-search-input">
                <Search size={16} />
                <input
                  type="text"
                  placeholder={t(
                    "jobSeekerPositions.filters.searchPlaceholder"
                  )}
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                />
                {filters.search && (
                  <button
                    className="jsp-clear-search"
                    onClick={(e) => {
                      e.preventDefault();
                      handleFilterChange("search", "");
                    }}
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>

            <div className="jsp-filter-group">
              <label>{t("jobSeekerPositions.filters.employmentType")}</label>
              <select
                value={filters.employmentType}
                onChange={(e) =>
                  handleFilterChange("employmentType", e.target.value)
                }
              >
                <option value="all">
                  {t("jobSeekerPositions.filters.allTypes")}
                </option>
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="jsp-filter-group">
              <label>{t("jobSeekerPositions.filters.category")}</label>
              <select
                value={filters.positionCategory}
                onChange={(e) =>
                  handleFilterChange("positionCategory", e.target.value)
                }
              >
                <option value="all">
                  {t("jobSeekerPositions.filters.allCategories")}
                </option>
                {POSITION_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="jsp-filter-actions">
              <button className="button secondary small" onClick={clearFilters}>
                {t("jobSeekerPositions.filters.clearAll")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
