import type { useConsentDetailState } from "./useConsentDetailState";

export function createConsentDetailTable(
  ctx: ReturnType<typeof useConsentDetailState>
) {
  const {
    document,
    location,
    pagination,
    records,
    selectedRecords,
    setDateFilter,
    setNameFilter,
    setPagination,
    setSearchTerm,
    setSelectedRecords,
    setStatusFilter,
    setTypeFilter,
  } = ctx;
  // Utility functions
  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("");
    setTypeFilter("");
    setNameFilter("");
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

  // Selection handlers
  const handleSelectRecord = (recordId: string, isSelected: boolean) => {
    const newSelectedRecords = new Set(selectedRecords);
    if (isSelected) {
      newSelectedRecords.add(recordId);
    } else {
      newSelectedRecords.delete(recordId);
    }
    setSelectedRecords(newSelectedRecords);
  };

  const handleSelectAll = (isSelected: boolean) => {
    if (isSelected) {
      const allRecordIds = records.map((record) => record.id);
      setSelectedRecords(new Set(allRecordIds));
    } else {
      setSelectedRecords(new Set());
    }
  };

  const isAllSelected =
    records.length > 0 && selectedRecords.size === records.length;
  const isIndeterminate =
    selectedRecords.size > 0 && selectedRecords.size < records.length;
  const consentModeFromNavigation = (
    location.state as { consentMode?: string } | null
  )?.consentMode;
  const isAutofillConsent = document
    ? document.consentMode === "autofill"
    : consentModeFromNavigation === "autofill";
  const hasPendingRecipientDocument =
    isAutofillConsent &&
    records.some((record) => !record.filledDocumentFilePath);

  return {
    resetFilters,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
    handleSelectRecord,
    handleSelectAll,
    isAllSelected,
    isIndeterminate,
    consentModeFromNavigation,
    isAutofillConsent,
    hasPendingRecipientDocument,
  };
}
