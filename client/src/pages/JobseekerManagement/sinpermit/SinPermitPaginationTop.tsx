import type { useSinPermitState } from "./useSinPermitState";
import type { createSinPermitHandlers } from "./createSinPermitHandlers";

export function SinPermitPaginationTop(
  props: Pick<ReturnType<typeof useSinPermitState>, "t" | "pagination"> &
    Pick<ReturnType<typeof createSinPermitHandlers>, "handleLimitChange">
) {
  const { handleLimitChange, pagination, t } = props;
  return (
    <>
      {/* Pagination Controls - Top */}
      <div className="pagination-controls top">
        <div className="pagination-info">
          <span className="pagination-text">
            {t("sinWorkPermitManagement.pagination.showing", {
              start: Math.min(
                (pagination.page - 1) * pagination.limit + 1,
                pagination.total
              ),
              end: Math.min(
                pagination.page * pagination.limit,
                pagination.total
              ),
              total: pagination.total,
            })}
            {pagination.totalFiltered !== pagination.total && (
              <span className="filtered-info">
                {t("sinWorkPermitManagement.pagination.filteredFrom", {
                  total: pagination.total,
                })}
              </span>
            )}
          </span>
        </div>
        <div className="pagination-size-selector">
          <label htmlFor="pageSize" className="page-size-label">
            {t("sinWorkPermitManagement.pagination.show")}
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
            {t("sinWorkPermitManagement.pagination.perPage")}
          </span>
        </div>
      </div>
    </>
  );
}
