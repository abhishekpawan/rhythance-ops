import { ChevronLeft, ChevronRight } from "lucide-react";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingHandlers } from "./usePositionMatchingHandlers";

export function PositionMatchingPagination(
  props: Pick<ReturnType<typeof usePositionMatchingState>, "t" | "pagination"> &
    Pick<
      ReturnType<typeof usePositionMatchingHandlers>,
      "handleLimitChange" | "handlePreviousPage" | "handleNextPage"
    >
) {
  const {
    handleLimitChange,
    handleNextPage,
    handlePreviousPage,
    pagination,
    t,
  } = props;
  return (
    <>
      <div className="pagination-controls">
        <div className="pagination-info">
          <span className="pagination-text">
            {t("positionMatching.pagination.showing", {
              start: (pagination.page - 1) * pagination.limit + 1,
              end: Math.min(
                pagination.page * pagination.limit,
                pagination.totalFiltered
              ),
              total: pagination.totalFiltered,
            })}
          </span>
        </div>

        <div className="pagination-size-selector">
          <label htmlFor="pageSize" className="page-size-label">
            {t("positionMatching.pagination.show")}:
          </label>
          <select
            id="pageSize"
            value={pagination.limit}
            onChange={(e) => handleLimitChange(parseInt(e.target.value))}
            className="page-size-select"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span className="page-size-label">
            {t("positionMatching.pagination.perPage")}
          </span>
        </div>

        <div className="pagination-buttons">
          <button
            className="pagination-btn"
            onClick={handlePreviousPage}
            disabled={!pagination.hasPrevPage}
          >
            <ChevronLeft size={16} />
            <span>{t("buttons.previous")}</span>
          </button>

          <span className="page-indicator">
            {t("positionMatching.pagination.pageOf", {
              current: pagination.page,
              total: pagination.totalPages,
            })}
          </span>

          <button
            className="pagination-btn"
            onClick={handleNextPage}
            disabled={!pagination.hasNextPage}
          >
            <span>{t("buttons.next")}</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </>
  );
}
