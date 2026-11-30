import { useCallback, useEffect } from "react";
import { getConsentRecords } from "../../../services/api/consent";
import type { useConsentDetailState } from "./useConsentDetailState";

export function useConsentDetailRecords(
  ctx: ReturnType<typeof useConsentDetailState>
) {
  const {
    dateFilter,
    documentId,
    nameFilter,
    pagination,
    searchTerm,
    setDocument,
    setError,
    setLoading,
    setPagination,
    setRecords,
    statusFilter,
    t,
    typeFilter,
  } = ctx;
  // Fetch consent records with filters
  const fetchRecords = useCallback(async () => {
    if (!documentId) return;

    setLoading(true);
    setError(null);

    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        statusFilter: statusFilter,
        typeFilter: typeFilter,
        nameFilter: nameFilter,
        dateFilter: dateFilter,
      };

      const response = await getConsentRecords(documentId, params);

      setDocument(response.document);
      setRecords(response.records);
      setPagination(response.pagination);
    } catch (err) {
      setError(t("consent.detail.failedToFetchRecords"));
    } finally {
      setLoading(false);
    }
  }, [
    documentId,
    pagination.page,
    pagination.limit,
    searchTerm,
    statusFilter,
    typeFilter,
    nameFilter,
    dateFilter,
  ]);

  // Debounced fetch effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchRecords();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [fetchRecords]);

  // Reset to first page when filters change
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [searchTerm, statusFilter, typeFilter, nameFilter, dateFilter]);

  return { fetchRecords };
}
