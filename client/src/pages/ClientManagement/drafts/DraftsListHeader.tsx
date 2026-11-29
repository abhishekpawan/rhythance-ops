import { Search } from "lucide-react";
import type { useClientDraftsState } from "./useClientDraftsState";
import type { createDraftFilters } from "./createDraftFilters";

export function DraftsListHeader(
  props: Pick<
    ReturnType<typeof useClientDraftsState>,
    "globalSearch" | "setGlobalSearch"
  > &
    Pick<ReturnType<typeof createDraftFilters>, "resetFilters">
) {
  const { globalSearch, resetFilters, setGlobalSearch } = props;
  return (
    <>
      <div className="card-header">
        <h2>Saved Drafts</h2>
        <p>Continue working on previously saved client drafts.</p>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Global search..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              className="search-input"
            />
            <button
              className="button secondary button-icon reset-filters-btn"
              onClick={resetFilters}
            >
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
