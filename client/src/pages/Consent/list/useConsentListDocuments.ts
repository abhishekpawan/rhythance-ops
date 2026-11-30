import { useCallback, useEffect } from "react";
import { getConsentDocuments } from "../../../services/api/consent";
import type { useConsentListState } from "./useConsentListState";

export function useConsentListDocuments(
  ctx: ReturnType<typeof useConsentListState>
) {
  const {
    dateFilter,
    fileNameFilter,
    pagination,
    recipientTypeFilter,
    searchTerm,
    setDocuments,
    setError,
    setLoading,
    setPagination,
    statusFilter,
    uploaderFilter,
  } = ctx;
  // Fetch consent documents with filters
  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        fileNameFilter: fileNameFilter,
        uploaderFilter: uploaderFilter,
        statusFilter: statusFilter,
        recipientTypeFilter: recipientTypeFilter,
        dateFilter: dateFilter,
      };

      const response = await getConsentDocuments(params);

      setDocuments(response.documents);
      setPagination(response.pagination);
    } catch (err) {
      console.error("Error fetching consent documents:", err);
      setError("Failed to fetch consent documents. Please try again.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [
    pagination.page,
    pagination.limit,
    searchTerm,
    fileNameFilter,
    uploaderFilter,
    statusFilter,
    recipientTypeFilter,
    dateFilter,
  ]);

  // Debounced fetch effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchDocuments();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [fetchDocuments]);

  // Reset to first page when filters change
  useEffect(() => {
    if (pagination.page !== 1) {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [
    searchTerm,
    fileNameFilter,
    uploaderFilter,
    statusFilter,
    recipientTypeFilter,
    dateFilter,
    pagination.page,
  ]);

  return { fetchDocuments };
}
