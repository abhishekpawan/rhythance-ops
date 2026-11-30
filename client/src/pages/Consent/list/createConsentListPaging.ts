import type { useConsentListState } from "./useConsentListState";

export function createConsentListPaging(
  ctx: ReturnType<typeof useConsentListState>
) {
  const {
    pagination,
    setDateFilter,
    setFileNameFilter,
    setPagination,
    setRecipientTypeFilter,
    setSearchTerm,
    setStatusFilter,
    setUploaderFilter,
  } = ctx;
  // Utility functions
  const resetFilters = () => {
    setSearchTerm("");
    setFileNameFilter("");
    setUploaderFilter("");
    setStatusFilter("");
    setRecipientTypeFilter("");
    setDateFilter("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const handlePreviousPage = () => {
    if (pagination.hasPrevPage) {
      setPagination((prev) => ({ ...prev, page: prev.page - 1 }));
    }
  };

  const handleNextPage = () => {
    if (pagination.hasNextPage) {
      setPagination((prev) => ({ ...prev, page: prev.page + 1 }));
    }
  };

  return {
    resetFilters,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
  };
}
