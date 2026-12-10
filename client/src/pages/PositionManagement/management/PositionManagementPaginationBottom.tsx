import { ChevronLeft, ChevronRight } from "lucide-react";
import type { usePositionManagementState } from "./usePositionManagementState";
import type { createPositionManagementHandlers } from "./createPositionManagementHandlers";

export function PositionManagementPaginationBottom(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    "loading" | "pagination" | "t"
  > &
    Pick<
      ReturnType<typeof createPositionManagementHandlers>,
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
              {t("positionManagement.pagination.pageOf", {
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
              title={t("positionManagement.pagination.previousPage")}
              aria-label={t("positionManagement.pagination.previousPage")}
            >
              <ChevronLeft size={16} />
              <span>{t("positionManagement.pagination.previous")}</span>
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
                      aria-label={t("positionManagement.pagination.goToPage", {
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
              title={t("positionManagement.pagination.nextPage")}
              aria-label={t("positionManagement.pagination.nextPage")}
            >
              <span>{t("positionManagement.pagination.next")}</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
