import { useCallback } from "react";
import {
  ClientDraftPaginationParams,
  PaginatedClientDraftResponse,
  getAllClientDrafts,
} from "../../../services/api/client";
import type { useClientDraftsState } from "./useClientDraftsState";
import { useLanguage } from "../../../contexts/language/language-provider";

export function useClientDraftsFetch(
  ctx: ReturnType<typeof useClientDraftsState>
) {
  const { t } = useLanguage();
  const {
    companyNameFilter,
    contactPersonFilter,
    createdDateFilter,
    dateFilter,
    globalSearch,
    listNameFilter,
    pagination,
    setDrafts,
    setError,
    setLoading,
    setPagination,
    shortCodeFilter,
  } = ctx;
  // Debounced fetch function
  const fetchDrafts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params: ClientDraftPaginationParams = {
        page: pagination.page,
        limit: pagination.limit,
        search: globalSearch,
        companyNameFilter: companyNameFilter,
        shortCodeFilter: shortCodeFilter,
        listNameFilter: listNameFilter,
        contactPersonFilter: contactPersonFilter,
        dateFilter: dateFilter || undefined,
        createdDateFilter: createdDateFilter || undefined,
      };

      const response: PaginatedClientDraftResponse =
        await getAllClientDrafts(params);
      setDrafts(response.drafts);
      setPagination(response.pagination);
    } catch (err) {
      setError(t("clientManagement.drafts.messages.fetchFailed"));
      console.error("Error fetching client drafts:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dependency list kept as before the split (R-6s)
  }, [
    pagination.page,
    pagination.limit,
    globalSearch,
    companyNameFilter,
    shortCodeFilter,
    listNameFilter,
    contactPersonFilter,
    dateFilter,
    createdDateFilter,
  ]);

  return { fetchDrafts };
}
