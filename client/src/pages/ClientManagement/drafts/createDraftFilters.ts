import { ClientData } from "../../../services/api/client";
import { createPagingHandlers } from "../clientPaging";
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

  const { handlePageChange, handleLimitChange } =
    createPagingHandlers(setPagination);

  return {
    getLastUpdatedDate,
    resetFilters,
    handlePageChange,
    handleLimitChange,
  };
}
