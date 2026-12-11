import { Search } from "lucide-react";
import type { usePositionDraftsState } from "./usePositionDraftsState";
import type { createPositionDraftsHandlers } from "./createPositionDraftsHandlers";

export function PositionDraftsCardHeader(
  props: Pick<
    ReturnType<typeof usePositionDraftsState>,
    "t" | "searchTerm" | "setSearchTerm"
  > &
    Pick<ReturnType<typeof createPositionDraftsHandlers>, "resetFilters">
) {
  const { resetFilters, searchTerm, setSearchTerm, t } = props;
  return (
    <>
      <div className="card-header position-card-header">
        <h2>{t("positionDrafts.yourSavedDrafts")}</h2>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder={t("positionDrafts.globalSearch")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button
              className="button secondary button-icon reset-filters-btn"
              onClick={resetFilters}
            >
              <span>{t("positionDrafts.resetFilters")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
