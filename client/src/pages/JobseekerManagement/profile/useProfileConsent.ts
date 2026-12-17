import { useEffect } from "react";
import { getConsentRecordsByEntity } from "../../../services/api/consent";
import type { useProfileState } from "./useProfileState";

export function useProfileConsent(ctx: ReturnType<typeof useProfileState>) {
  const {
    consentPagination,
    profile,
    setConsentError,
    setConsentLoading,
    setConsentPagination,
    setConsentRecords,
    t,
  } = ctx;
  // Fetch consent records when profile is loaded
  useEffect(() => {
    const fetchConsentRecords = async (page = 1) => {
      if (!profile?.id) return;
      setConsentLoading(true);
      setConsentError(null);
      try {
        const response = await getConsentRecordsByEntity(profile.id, {
          page,
          limit: consentPagination.itemsPerPage,
          consentableType: "jobseeker_profile",
        });
        setConsentRecords(response.records);
        setConsentPagination((prev) => ({
          ...prev,
          currentPage: response.pagination.page,
          totalPages: response.pagination.totalPages,
          totalItems: response.pagination.total,
          itemsPerPage: response.pagination.limit,
        }));
      } catch (err) {
        setConsentError(
          err instanceof Error
            ? err.message
            : t("messages.failedToFetchConsentRecords")
        );
        setConsentRecords([]);
        setConsentPagination((prev) => ({
          ...prev,
          currentPage: 1,
          totalPages: 1,
          totalItems: 0,
        }));
      } finally {
        setConsentLoading(false);
      }
    };
    if (profile?.id) {
      fetchConsentRecords(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  // Pagination handlers for consent records
  const handleConsentPageChange = (page: number) => {
    setConsentPagination((prev) => ({ ...prev, currentPage: page }));
  };
  useEffect(() => {
    if (profile?.id) {
      const fetchConsentRecords = async () => {
        setConsentLoading(true);
        setConsentError(null);
        try {
          const response = await getConsentRecordsByEntity(profile.id, {
            page: consentPagination.currentPage,
            limit: consentPagination.itemsPerPage,
            consentableType: "jobseeker_profile",
          });
          setConsentRecords(response.records);
          setConsentPagination((prev) => ({
            ...prev,
            currentPage: response.pagination.page,
            totalPages: response.pagination.totalPages,
            totalItems: response.pagination.total,
            itemsPerPage: response.pagination.limit,
          }));
        } catch (err) {
          setConsentError(
            err instanceof Error
              ? err.message
              : t("messages.failedToFetchConsentRecords")
          );
          setConsentRecords([]);
          setConsentPagination((prev) => ({
            ...prev,
            currentPage: 1,
            totalPages: 1,
            totalItems: 0,
          }));
        } finally {
          setConsentLoading(false);
        }
      };
      fetchConsentRecords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consentPagination.currentPage, profile?.id]);

  return { handleConsentPageChange };
}
