import { ChevronLeft, ChevronRight } from "lucide-react";
import type { useUsersState } from "./useUsersState";
import type { useUsersList } from "./useUsersList";

export function UsersPaginationBottom(
  props: Pick<
    ReturnType<typeof useUsersState>,
    "loading" | "pagination" | "t"
  > &
    Pick<
      ReturnType<typeof useUsersList>,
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
        <div className="pagination-controls bottom">
          <div className="pagination-info">
            <span className="pagination-text">
              {t("userManagement.pagination.page")} {pagination.page}{" "}
              {t("userManagement.pagination.of")} {pagination.totalPages}
            </span>
          </div>
          <div className="pagination-buttons">
            <button
              className="pagination-btn prev"
              onClick={handlePreviousPage}
              disabled={!pagination.hasPrevPage}
              title={t("userManagement.pagination.previousPage")}
              aria-label={t("userManagement.pagination.previousPage")}
            >
              <ChevronLeft size={16} />
              <span>{t("buttons.previous")}</span>
            </button>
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
                      className={`page-number-btn ${pageNum === pagination.page ? "active" : ""}`}
                      onClick={() => handlePageChange(pageNum)}
                      aria-label={`${t("userManagement.pagination.goToPage")} ${pageNum}`}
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
              title={t("userManagement.pagination.nextPage")}
              aria-label={t("userManagement.pagination.nextPage")}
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
