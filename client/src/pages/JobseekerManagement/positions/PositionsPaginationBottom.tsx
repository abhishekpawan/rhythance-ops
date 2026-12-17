import { ChevronLeft, ChevronRight } from "lucide-react";
import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";
import type { createJobSeekerPositionsHandlers } from "./createJobSeekerPositionsHandlers";

export function PositionsPaginationBottom(
  props: Pick<
    ReturnType<typeof useJobSeekerPositionsState>,
    "loading" | "pagination" | "t"
  > &
    Pick<
      ReturnType<typeof createJobSeekerPositionsHandlers>,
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
      {/* Pagination Controls - Bottom */}
      {!loading && pagination.totalPages > 1 && (
        <div className="jsp-pagination-controls bottom">
          <div className="jsp-pagination-info">
            <span className="jsp-pagination-text">
              {t("jobSeekerPositions.pagination.page", {
                current: pagination.currentPage,
                total: pagination.totalPages,
              })}
            </span>
          </div>
          <div className="jsp-pagination-buttons">
            <button
              className="jsp-pagination-btn prev"
              onClick={handlePreviousPage}
              disabled={pagination.currentPage === 1}
              title={t("jobSeekerPositions.pagination.previousPage")}
              aria-label={t("jobSeekerPositions.pagination.previousPage")}
            >
              <ChevronLeft size={16} />
              <span>{t("jobSeekerPositions.pagination.previous")}</span>
            </button>

            {/* Page numbers */}
            <div className="jsp-page-numbers">
              {Array.from(
                { length: Math.min(5, pagination.totalPages) },
                (_, i) => {
                  let pageNum;
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (
                    pagination.currentPage >=
                    pagination.totalPages - 2
                  ) {
                    pageNum = pagination.totalPages - 4 + i;
                  } else {
                    pageNum = pagination.currentPage - 2 + i;
                  }

                  return (
                    <button
                      key={pageNum}
                      className={`jsp-page-number-btn ${pageNum === pagination.currentPage ? "active" : ""}`}
                      onClick={() => handlePageChange(pageNum)}
                      aria-label={t("jobSeekerPositions.pagination.goToPage", {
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
              className="jsp-pagination-btn next"
              onClick={handleNextPage}
              disabled={pagination.currentPage === pagination.totalPages}
              title={t("jobSeekerPositions.pagination.nextPage")}
              aria-label={t("jobSeekerPositions.pagination.nextPage")}
            >
              <span>{t("jobSeekerPositions.pagination.next")}</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
