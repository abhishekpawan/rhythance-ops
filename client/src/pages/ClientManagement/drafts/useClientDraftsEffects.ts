import { useEffect } from "react";
import type { useClientDraftsFetch } from "./useClientDraftsFetch";
import type { useClientDraftsState } from "./useClientDraftsState";

export function useClientDraftsEffects(
  ctx: ReturnType<typeof useClientDraftsFetch> &
    ReturnType<typeof useClientDraftsState>
) {
  const {
    companyNameFilter,
    contactPersonFilter,
    createdDateFilter,
    dateFilter,
    fetchDrafts,
    globalSearch,
    listNameFilter,
    pagination,
    setPagination,
    shortCodeFilter,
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
    globalSearch,
    companyNameFilter,
    shortCodeFilter,
    listNameFilter,
    contactPersonFilter,
    dateFilter,
    createdDateFilter,
  ]);

  return {};
}
