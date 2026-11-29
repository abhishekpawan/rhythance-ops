import { useEffect } from "react";
import { getClient } from "../../../services/api/client";
import { getConsentRecordsByEntity } from "../../../services/api/consent";
import type { useClientViewState } from "./useClientViewState";
import type { useClientViewHooks } from "./useClientViewHooks";

export function useClientViewEffects(
  ctx: ReturnType<typeof useClientViewState> &
    ReturnType<typeof useClientViewHooks>
) {
  const {
    client,
    consentPagination,
    id,
    setClient,
    setConsentError,
    setConsentLoading,
    setConsentPagination,
    setConsentRecords,
    setError,
    setLoading,
    t,
  } = ctx;
  useEffect(() => {
    const fetchClient = async () => {
      try {
        setLoading(true);
        if (!id) throw new Error(t("clientManagement.view.missingId"));
        const data = await getClient(id);
        setClient(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : t("clientManagement.view.fetchFailed")
        );
        console.error("Error fetching client:", err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchClient();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dependency list kept as before the split (R-6s)
  }, [id]);

  // Fetch consent records when client is loaded
  useEffect(() => {
    const fetchConsentRecords = async (page = 1) => {
      if (!client?.id) return;
      setConsentLoading(true);
      setConsentError(null);
      try {
        const response = await getConsentRecordsByEntity(client.id, {
          page,
          limit: consentPagination.itemsPerPage,
          consentableType: "client",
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
            : t("clientManagement.view.consent.fetchFailed")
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
    if (client?.id) {
      fetchConsentRecords(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client?.id]);

  useEffect(() => {
    if (client && client.id) {
      const fetchConsentRecords = async () => {
        setConsentLoading(true);
        setConsentError(null);
        try {
          const response = await getConsentRecordsByEntity(
            client.id as string,
            {
              page: consentPagination.currentPage,
              limit: consentPagination.itemsPerPage,
              consentableType: "client",
            }
          );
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
              : t("clientManagement.view.consent.fetchFailed")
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
  }, [consentPagination.currentPage, client?.id]);

  return {};
}
