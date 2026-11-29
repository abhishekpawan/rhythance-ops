import { ClientData } from "../../../services/api/client";
import type { useClientDraftsState } from "./useClientDraftsState";

export function createDraftFilters(
  ctx: ReturnType<typeof useClientDraftsState>
) {
  const {
    setCompanyNameFilter,
    setContactPersonFilter,
    setCreatedDateFilter,
    setDateFilter,
    setGlobalSearch,
    setListNameFilter,
    setPagination,
    setShortCodeFilter,
  } = ctx;
  const getLastUpdatedDate = (draft: ClientData): string | undefined => {
    // Try different possible date fields in order of preference
    return draft.lastUpdated || draft.updatedAt || draft.createdAt;
  };

  const resetFilters = () => {
    setGlobalSearch("");
    setCompanyNameFilter("");
    setShortCodeFilter("");
    setListNameFilter("");
    setContactPersonFilter("");
    setDateFilter("");
    setCreatedDateFilter("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  return {
    getLastUpdatedDate,
    resetFilters,
    handlePageChange,
    handleLimitChange,
  };
}
