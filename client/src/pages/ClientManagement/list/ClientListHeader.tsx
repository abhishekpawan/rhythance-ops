import { Search } from "lucide-react";
import type { useClientListState } from "./useClientListState";
import type { createListFilters } from "./createListFilters";
import { useLanguage } from "../../../contexts/language/language-provider";

export function ClientListHeader(
  props: Pick<
    ReturnType<typeof useClientListState>,
    "searchTerm" | "setSearchTerm"
  > &
    Pick<ReturnType<typeof createListFilters>, "resetFilters">
) {
  const { t } = useLanguage();
  const { resetFilters, searchTerm, setSearchTerm } = props;
  return (
    <>
      <div className="card-header">
        <h2>{t("clientManagement.list.heading")}</h2>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder={t("clientManagement.list.globalSearch")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button
              className="button secondary button-icon reset-filters-btn"
              onClick={resetFilters}
            >
              <span>{t("clientManagement.list.resetFilters")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
