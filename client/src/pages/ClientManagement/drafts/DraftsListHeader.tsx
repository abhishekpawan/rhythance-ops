import { Search } from "lucide-react";
import type { useClientDraftsState } from "./useClientDraftsState";
import type { createDraftFilters } from "./createDraftFilters";
import { useLanguage } from "../../../contexts/language/language-provider";

export function DraftsListHeader(
  props: Pick<
    ReturnType<typeof useClientDraftsState>,
    "globalSearch" | "setGlobalSearch"
  > &
    Pick<ReturnType<typeof createDraftFilters>, "resetFilters">
) {
  const { t } = useLanguage();
  const { globalSearch, resetFilters, setGlobalSearch } = props;
  return (
    <>
      <div className="card-header">
        <h2>{t("clientManagement.drafts.heading")}</h2>
        <p>{t("clientManagement.drafts.intro")}</p>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder={t("clientManagement.list.globalSearch")}
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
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
