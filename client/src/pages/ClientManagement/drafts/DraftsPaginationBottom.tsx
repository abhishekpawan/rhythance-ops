import { ChevronLeft, ChevronRight } from "lucide-react";
import type { useClientDraftsState } from "./useClientDraftsState";
import type { createDraftFilters } from "./createDraftFilters";

export function DraftsPaginationBottom(
  props: Pick<
    ReturnType<typeof useClientDraftsState>,
    "loading" | "pagination"
  > &
    Pick<
      ReturnType<typeof createDraftFilters>,
      "handlePreviousPage" | "handlePageChange" | "handleNextPage"
    >
) {
  const {
    handleNextPage,
    handlePageChange,
    handlePreviousPage,
    loading,
    pagination,
  } = props;
  return (
    <>
      {/* Pagination Controls - Bottom */}
      {!loading && pagination.totalPages > 1 && (
        <div className="pagination-controls bottom">
          <div className="pagination-info">
            <span className="pagination-text">
              Page {pagination.page} of {pagination.totalPages}
            </span>
          </div>
          <div className="pagination-buttons">
            <button
              className="pagination-btn prev"
              onClick={handlePreviousPage}
              disabled={!pagination.hasPrevPage}
              title="Previous page"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
              <span>Previous</span>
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
                      aria-label={`Go to page ${pageNum}`}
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
              title="Next page"
              aria-label="Next page"
            >
              <span>Next</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
