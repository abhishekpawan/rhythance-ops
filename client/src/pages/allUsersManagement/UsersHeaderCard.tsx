import { Search } from "lucide-react";
import type { useUsersState } from "./useUsersState";
import type { useUsersList } from "./useUsersList";

export function UsersHeaderCard(
  props: Pick<
    ReturnType<typeof useUsersState>,
    "t" | "searchTerm" | "setSearchTerm"
  > &
    Pick<ReturnType<typeof useUsersList>, "resetFilters">
) {
  const { resetFilters, searchTerm, setSearchTerm, t } = props;
  return (
    <>
      <div className="card-header">
        <h2>{t("userManagement.allSignedUpUsers")}</h2>
        <div className="filter-container">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder={t("userManagement.globalSearch")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button
              className="button secondary button-icon reset-filters-btn"
              onClick={resetFilters}
            >
              <span>{t("userManagement.resetFilters")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
