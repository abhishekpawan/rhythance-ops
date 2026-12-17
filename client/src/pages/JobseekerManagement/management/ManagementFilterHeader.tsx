import { Search } from "lucide-react";
import type { useManagementState } from "./useManagementState";
import type { createManagementHandlers } from "./createManagementHandlers";

export function ManagementFilterHeader(
  props: Pick<
    ReturnType<typeof useManagementState>,
    "t" | "searchTerm" | "setSearchTerm"
  > &
    Pick<ReturnType<typeof createManagementHandlers>, "resetFilters">
) {
  const { resetFilters, searchTerm, setSearchTerm, t } = props;
  return (
    <>
      <div className="card-header">
        <h2>{t("jobseekerManagement.profilesTitle")}</h2>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder={t("jobseekerManagement.globalSearch")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button
              className="button secondary button-icon reset-filters-btn"
              onClick={resetFilters}
            >
              <span>{t("jobseekerManagement.resetFilters")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
