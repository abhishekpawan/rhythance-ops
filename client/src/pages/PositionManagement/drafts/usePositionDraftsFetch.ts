import { useCallback } from "react";
import { getAllPositionDrafts } from "../../../services/api/position";
import type { usePositionDraftsState } from "./usePositionDraftsState";

export function usePositionDraftsFetch(
  ctx: ReturnType<typeof usePositionDraftsState>
) {
  const {
    clientFilter,
    createdDateFilter,
    creatorFilter,
    dateFilter,
    pagination,
    positionCodeFilter,
    positionIdFilter,
    searchTerm,
    setDrafts,
    setError,
    setLoading,
    setPagination,
    startDateFilter,
    t,
    titleFilter,
    updaterFilter,
  } = ctx;
  // Debounced fetch function
  const fetchDrafts = useCallback(async () => {
    try {
      console.log("Fetching position drafts...");
      setLoading(true);

      const params: {
        page: number;
        limit: number;
        search?: string;
        titleFilter?: string;
        clientFilter?: string;
        positionIdFilter?: string;
        positionCodeFilter?: string;
        creatorFilter?: string;
        updaterFilter?: string;
        dateFilter?: string;
        createdDateFilter?: string;
        startDateFilter?: string;
      } = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (titleFilter.trim()) params.titleFilter = titleFilter.trim();
      if (clientFilter.trim()) params.clientFilter = clientFilter.trim();
      if (positionIdFilter.trim())
        params.positionIdFilter = positionIdFilter.trim();
      if (positionCodeFilter.trim())
        params.positionCodeFilter = positionCodeFilter.trim();
      if (creatorFilter.trim()) params.creatorFilter = creatorFilter.trim();
      if (updaterFilter.trim()) params.updaterFilter = updaterFilter.trim();
      if (dateFilter) params.dateFilter = dateFilter;
      if (createdDateFilter) params.createdDateFilter = createdDateFilter;
      if (startDateFilter) params.startDateFilter = startDateFilter;

      const data = await getAllPositionDrafts(params);

      setDrafts(data.drafts);
      setPagination(data.pagination);
    } catch (err) {
      console.error("Error fetching drafts:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("positionDrafts.messages.draftsFetchFailed");
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pagination.page,
    pagination.limit,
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

  return { fetchDrafts };
}
