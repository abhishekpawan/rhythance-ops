import { Search } from "lucide-react";
import type { useDraftsState } from "./useDraftsState";
import type { createDraftsHandlers } from "./createDraftsHandlers";

export function DraftsFilterHeader(
  props: Pick<
    ReturnType<typeof useDraftsState>,
    "t" | "searchTerm" | "setSearchTerm"
  > &
    Pick<ReturnType<typeof createDraftsHandlers>, "resetFilters">
) {
  const { resetFilters, searchTerm, setSearchTerm, t } = props;
  return (
    <>
      <div className="card-header">
        <h2>{t("jobseekerDrafts.yourSavedDrafts")}</h2>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder={t("jobseekerDrafts.globalSearch")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button
              className="button secondary button-icon reset-filters-btn"
              onClick={resetFilters}
            >
              <span>{t("jobseekerDrafts.resetFilters")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
