import { Search } from "lucide-react";
import type { useClientListState } from "./useClientListState";
import type { createListFilters } from "./createListFilters";

export function ClientListHeader(
  props: Pick<
    ReturnType<typeof useClientListState>,
    "searchTerm" | "setSearchTerm"
  > &
    Pick<ReturnType<typeof createListFilters>, "resetFilters">
) {
  const { resetFilters, searchTerm, setSearchTerm } = props;
  return (
    <>
      <div className="card-header">
        <h2>Client List</h2>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Global search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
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
