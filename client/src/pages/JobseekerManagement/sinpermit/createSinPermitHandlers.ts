import { formatCalendarDate } from "../../../utils/dateUtils";
import type { useSinPermitState } from "./useSinPermitState";

export function createSinPermitHandlers(
  ctx: ReturnType<typeof useSinPermitState>
) {
  const {
    navigate,
    pagination,
    setEmailFilter,
    setNameFilter,
    setPagination,
    setPhoneFilter,
    setSearchTerm,
    setSinExpiryFilter,
    setSinExpiryStatusFilter,
    setSinNumberFilter,
    setWorkPermitExpiryFilter,
    setWorkPermitExpiryStatusFilter,
    setWorkPermitUciFilter,
    t,
  } = ctx;
  const handleViewProfile = (id: string) => {
    navigate(`/jobseekers/${id}`);
  };

  // Helper to reset all filters
  const resetFilters = () => {
    setSearchTerm("");
    setNameFilter("");
    setEmailFilter("");
    setPhoneFilter("");
    setSinNumberFilter("");
    setSinExpiryFilter("");
    setWorkPermitUciFilter("");
    setWorkPermitExpiryFilter("");
    setSinExpiryStatusFilter("all");
    setWorkPermitExpiryStatusFilter("all");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Pagination handlers
  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const handlePreviousPage = () => {
    if (pagination.hasPrevPage) {
      handlePageChange(pagination.page - 1);
    }
  };

  const handleNextPage = () => {
    if (pagination.hasNextPage) {
      handlePageChange(pagination.page + 1);
    }
  };

  // Format date for display
  const formatDate = (dateString?: string) => {
    return formatCalendarDate(
      dateString,
      "short",
      t("sinWorkPermitManagement.na")
    );
  };

  return {
    handleViewProfile,
    resetFilters,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
    formatDate,
  };
}
