import { useEffect } from "react";
import type { usePositionDraftsFetch } from "./usePositionDraftsFetch";
import type { usePositionDraftsState } from "./usePositionDraftsState";

export function usePositionDraftsEffects(
  ctx: ReturnType<typeof usePositionDraftsFetch> &
    ReturnType<typeof usePositionDraftsState>
) {
  const {
    clientFilter,
    createdDateFilter,
    creatorFilter,
    dateFilter,
    fetchDrafts,
    pagination,
    positionCodeFilter,
    positionIdFilter,
    searchTerm,
    setPagination,
    startDateFilter,
    titleFilter,
    updaterFilter,
  } = ctx;
  useEffect(() => {
    fetchDrafts();
  }, [fetchDrafts]);

  // Reset to first page when filters change
  useEffect(() => {
    if (pagination.page !== 1) {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }
  }, [
    searchTerm,
    titleFilter,
    clientFilter,
    positionIdFilter,
    positionCodeFilter,
    creatorFilter,
    updaterFilter,
    dateFilter,
    createdDateFilter,
    startDateFilter,
  ]);

  return {};
}
