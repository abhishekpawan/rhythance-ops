import { Search } from "lucide-react";
import type { usePositionManagementState } from "./usePositionManagementState";
import type { createPositionManagementHandlers } from "./createPositionManagementHandlers";

export function PositionManagementCardHeader(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    "t" | "searchTerm" | "setSearchTerm"
  > &
    Pick<ReturnType<typeof createPositionManagementHandlers>, "resetFilters">
) {
  const { resetFilters, searchTerm, setSearchTerm, t } = props;
  return (
    <>
      <div className="card-header position-card-header">
        <h2>{t("positionManagement.positionsTitle")}</h2>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder={t("positionManagement.globalSearch")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button
              className="button secondary button-icon reset-filters-btn"
              onClick={resetFilters}
            >
              <span>{t("positionManagement.resetFilters")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
