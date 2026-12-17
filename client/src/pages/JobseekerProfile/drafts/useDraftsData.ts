import { useCallback, useEffect } from "react";
import { getAllJobseekerDrafts } from "../../../services/api/jobseeker";
import type { useDraftsState } from "./useDraftsState";

export function useDraftsData(ctx: ReturnType<typeof useDraftsState>) {
  const {
    createdDateFilter,
    creatorFilter,
    dateFilter,
    emailFilter,
    pagination,
    searchTerm,
    setDrafts,
    setError,
    setLoading,
    setPagination,
    t,
    updaterFilter,
  } = ctx;
  // Debounced fetch function
  const fetchDrafts = useCallback(async () => {
    try {
      console.log("Fetching jobseeker drafts...");
      setLoading(true);

      const data = await getAllJobseekerDrafts({
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        emailFilter: emailFilter,
        creatorFilter: creatorFilter,
        updaterFilter: updaterFilter,
        dateFilter,
        createdDateFilter,
      });

      setDrafts(data.drafts);
      setPagination(data.pagination);
    } catch (err) {
      console.error("Error fetching drafts:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("jobseekerDrafts.failedToDeleteDraft");
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pagination.page,
    pagination.limit,
    searchTerm,
    emailFilter,
    creatorFilter,
    updaterFilter,
    dateFilter,
    createdDateFilter,
    t,
  ]);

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
    emailFilter,
    creatorFilter,
    updaterFilter,
    dateFilter,
    createdDateFilter,
  ]);

  return { fetchDrafts };
}
