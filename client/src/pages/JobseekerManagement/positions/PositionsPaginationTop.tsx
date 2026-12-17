import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";

export function PositionsPaginationTop(
  props: Pick<
    ReturnType<typeof useJobSeekerPositionsState>,
    "loading" | "pagination" | "t"
  >
) {
  const { loading, pagination, t } = props;
  return (
    <>
      {/* Pagination Controls - Top */}
      {!loading && pagination.totalPages > 1 && (
        <div className="jsp-pagination-controls top">
          <div className="jsp-pagination-info">
            <span className="jsp-pagination-text">
              {t("jobSeekerPositions.pagination.showing", {
                start: Math.min(
                  (pagination.currentPage - 1) * pagination.itemsPerPage + 1,
                  pagination.totalItems
                ),
                end: Math.min(
                  pagination.currentPage * pagination.itemsPerPage,
                  pagination.totalItems
                ),
                total: pagination.totalItems,
              })}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
