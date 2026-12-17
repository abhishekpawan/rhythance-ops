import type { useUsersState } from "./useUsersState";
import type { useUsersList } from "./useUsersList";

export function UsersPaginationTop(
  props: Pick<ReturnType<typeof useUsersState>, "t" | "pagination"> &
    Pick<ReturnType<typeof useUsersList>, "handleLimitChange">
) {
  const { handleLimitChange, pagination, t } = props;
  return (
    <>
      {/* Pagination Controls - Top */}
      <div className="pagination-controls top">
        <div className="pagination-info">
          <span className="pagination-text">
            {t("userManagement.pagination.showing")}{" "}
            {Math.min(
              (pagination.page - 1) * pagination.limit + 1,
              pagination.totalFiltered
            )}{" "}
            {t("userManagement.pagination.to")}{" "}
            {Math.min(
              pagination.page * pagination.limit,
              pagination.totalFiltered
            )}{" "}
            {t("userManagement.pagination.of")} {pagination.totalFiltered}{" "}
            {t("userManagement.pagination.entries")}
            {pagination.totalFiltered !== pagination.total && (
              <span className="filtered-info">
                {" "}
                ({t("userManagement.pagination.filteredFrom")}{" "}
                {pagination.total} {t("userManagement.pagination.totalEntries")}
                )
              </span>
            )}
          </span>
        </div>
        <div className="pagination-size-selector">
          <label htmlFor="pageSize" className="page-size-label">
            {t("userManagement.pagination.show")}
          </label>
          <select
            id="pageSize"
            value={pagination.limit}
            onChange={(e) => handleLimitChange(parseInt(e.target.value))}
            className="page-size-select"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span className="page-size-label">
            {t("userManagement.pagination.perPage")}
          </span>
        </div>
      </div>
    </>
  );
}
