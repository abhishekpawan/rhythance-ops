import { PositionStatus } from "./positionsTypes";
import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";

export function createJobSeekerPositionsHandlers(
  ctx: ReturnType<typeof useJobSeekerPositionsState>
) {
  const { pagination, setActiveTab, setPagination } = ctx;
  // Pagination handlers
  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, currentPage: page }));
  };

  const handleTabChange = (tab: PositionStatus) => {
    setActiveTab(tab);
    setPagination((prev) => ({ ...prev, currentPage: 1 })); // Reset to first page
  };

  const handlePreviousPage = () => {
    if (pagination.currentPage > 1) {
      handlePageChange(pagination.currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (pagination.currentPage < pagination.totalPages) {
      handlePageChange(pagination.currentPage + 1);
    }
  };

  return {
    handlePageChange,
    handleTabChange,
    handlePreviousPage,
    handleNextPage,
  };
}
