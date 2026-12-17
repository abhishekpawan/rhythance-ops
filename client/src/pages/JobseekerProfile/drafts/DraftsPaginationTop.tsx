import type { useDraftsState } from "./useDraftsState";
import type { createDraftsHandlers } from "./createDraftsHandlers";

export function DraftsPaginationTop(
  props: Pick<ReturnType<typeof useDraftsState>, "t" | "pagination"> &
    Pick<ReturnType<typeof createDraftsHandlers>, "handleLimitChange">
) {
  const { handleLimitChange, pagination, t } = props;
  return (
    <>
      {/* Pagination Controls - Top */}
      <div className="pagination-controls top">
        <div className="pagination-info">
          <span className="pagination-text">
            {t("jobseekerDrafts.pagination.showing")}{" "}
            {Math.min(
              (pagination.page - 1) * pagination.limit + 1,
              pagination.total
            )}{" "}
            {t("jobseekerDrafts.pagination.to")}{" "}
            {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
            {t("jobseekerDrafts.pagination.of")} {pagination.total}{" "}
            {t("jobseekerDrafts.pagination.entries")}
            {pagination.totalFiltered !== pagination.total && (
              <span className="filtered-info">
                {" "}
                ({t("jobseekerDrafts.pagination.filteredFrom")}{" "}
                {pagination.total}{" "}
                {t("jobseekerDrafts.pagination.totalEntries")})
              </span>
            )}
          </span>
        </div>
        <div className="pagination-size-selector">
          <label htmlFor="pageSize" className="page-size-label">
            {t("jobseekerDrafts.pagination.show")}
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
            {t("jobseekerDrafts.pagination.perPage")}
          </span>
        </div>
      </div>
    </>
  );
}
