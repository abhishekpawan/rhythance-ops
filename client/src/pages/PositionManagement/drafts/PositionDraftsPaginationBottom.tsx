import { ChevronLeft, ChevronRight } from "lucide-react";
import type { usePositionDraftsState } from "./usePositionDraftsState";
import type { createPositionDraftsHandlers } from "./createPositionDraftsHandlers";

export function PositionDraftsPaginationBottom(
  props: Pick<
    ReturnType<typeof usePositionDraftsState>,
    "loading" | "pagination" | "t"
  > &
    Pick<
      ReturnType<typeof createPositionDraftsHandlers>,
      "handlePreviousPage" | "handlePageChange" | "handleNextPage"
    >
) {
  const {
    handleNextPage,
    handlePageChange,
    handlePreviousPage,
    loading,
    pagination,
    t,
  } = props;
  return (
    <>
      {!loading && pagination.totalPages > 1 && (
        <div className="pagination-controls bottom">
          <div className="pagination-info">
            <span className="pagination-text">
              {t("positionDrafts.pagination.pageOf", {
                current: pagination.page,
                total: pagination.totalPages,
              })}
            </span>
          </div>
          <div className="pagination-buttons">
            <button
              className="pagination-btn prev"
              onClick={handlePreviousPage}
              disabled={!pagination.hasPrevPage}
              title={t("positionDrafts.pagination.previousPage")}
              aria-label={t("positionDrafts.pagination.previousPage")}
            >
              <ChevronLeft size={16} />
              <span>{t("buttons.previous")}</span>
            </button>

            {/* Page numbers */}
            <div className="page-numbers">
              {Array.from(
                { length: Math.min(5, pagination.totalPages) },
                (_, i) => {
                  let pageNum;
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.page >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i;
                  } else {
                    pageNum = pagination.page - 2 + i;
                  }

                  return (
                    <button
                      key={pageNum}
                      className={`page-number-btn ${
                        pageNum === pagination.page ? "active" : ""
                      }`}
                      onClick={() => handlePageChange(pageNum)}
                      aria-label={t("positionDrafts.pagination.goToPage", {
                        page: pageNum,
                      })}
                    >
                      {pageNum}
                    </button>
                  );
                }
              )}
            </div>

            <button
              className="pagination-btn next"
              onClick={handleNextPage}
              disabled={!pagination.hasNextPage}
              title={t("positionDrafts.pagination.nextPage")}
              aria-label={t("positionDrafts.pagination.nextPage")}
            >
              <span>{t("buttons.next")}</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
