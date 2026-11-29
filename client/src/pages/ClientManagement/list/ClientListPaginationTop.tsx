import type { useClientListState } from "./useClientListState";
import type { createListFilters } from "./createListFilters";

export function ClientListPaginationTop(
  props: Pick<ReturnType<typeof useClientListState>, "pagination"> &
    Pick<ReturnType<typeof createListFilters>, "handleLimitChange">
) {
  const { handleLimitChange, pagination } = props;
  return (
    <>
      {/* Pagination Controls - Top */}
      <div className="pagination-controls top">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing{" "}
            {Math.min(
              (pagination.page - 1) * pagination.limit + 1,
              pagination.total
            )}{" "}
            to {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
            of {pagination.total} entries
            {pagination.totalFiltered !== pagination.total && (
              <span className="filtered-info">
                {" "}
                (filtered from {pagination.total} total entries)
              </span>
            )}
          </span>
        </div>
        <div className="pagination-size-selector">
          <label htmlFor="pageSize" className="page-size-label">
            Show:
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
          <span className="page-size-label">per page</span>
        </div>
      </div>
    </>
  );
}
