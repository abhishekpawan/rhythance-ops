import type { useConsentDetailState } from "./useConsentDetailState";
import type { createConsentDetailTable } from "./createConsentDetailTable";

export function ConsentRecordsPaginationTop(
  props: Pick<
    ReturnType<typeof useConsentDetailState>,
    "t" | "pagination" | "loading"
  > &
    Pick<ReturnType<typeof createConsentDetailTable>, "handleLimitChange">
) {
  const { handleLimitChange, loading, pagination, t } = props;
  return (
    <>
      {/* Pagination Controls - Top */}
      <div className="pagination-controls top">
        <div className="pagination-info">
          <span className="pagination-text">
            {!loading && pagination.totalFiltered === 0
              ? t("consent.pagination.noEntries")
              : t("pagination.showing", {
                  start: Math.min(
                    (pagination.page - 1) * pagination.limit + 1,
                    pagination.totalFiltered
                  ),
                  end: Math.min(
                    pagination.page * pagination.limit,
                    pagination.totalFiltered
                  ),
                  total: pagination.totalFiltered,
                })}
            {pagination.totalFiltered !== pagination.total && (
              <span className="filtered-info">
                {" "}
                {t("pagination.filteredFromTotal", { total: pagination.total })}
              </span>
            )}
          </span>
        </div>
        <div className="pagination-size-selector">
          <label htmlFor="pageSize" className="page-size-label">
            {t("consent.pagination.show")}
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
            {t("consent.pagination.perPage")}
          </span>
        </div>
      </div>
    </>
  );
}
