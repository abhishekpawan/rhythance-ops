import { Search } from "lucide-react";
import type { useSinPermitState } from "./useSinPermitState";
import type { createSinPermitHandlers } from "./createSinPermitHandlers";

export function SinPermitFilterHeader(
  props: Pick<
    ReturnType<typeof useSinPermitState>,
    "t" | "searchTerm" | "setSearchTerm"
  > &
    Pick<ReturnType<typeof createSinPermitHandlers>, "resetFilters">
) {
  const { resetFilters, searchTerm, setSearchTerm, t } = props;
  return (
    <>
      <div className="card-header">
        <h2>{t("sinWorkPermitManagement.tableTitle")}</h2>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder={t("sinWorkPermitManagement.globalSearch")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button
              className="button secondary button-icon reset-filters-btn"
              onClick={resetFilters}
            >
              <span>{t("sinWorkPermitManagement.resetFilters")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
