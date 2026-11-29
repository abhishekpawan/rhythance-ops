import { useCallback } from "react";
import { getClients } from "../../../services/api/client";
import type { useClientListState } from "./useClientListState";
import { useLanguage } from "../../../contexts/language/language-provider";

export function useClientFetch(ctx: ReturnType<typeof useClientListState>) {
  const { t } = useLanguage();
  const {
    companyNameFilter,
    contactFilter,
    emailFilter,
    listNameFilter,
    mobileFilter,
    pagination,
    paymentCycleFilter,
    paymentMethodFilter,
    searchTerm,
    setClients,
    setError,
    setLoading,
    setPagination,
    shortCodeFilter,
  } = ctx;
  // Fetch clients with filters
  const fetchClients = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        searchTerm: searchTerm,
        companyNameFilter: companyNameFilter,
        shortCodeFilter: shortCodeFilter,
        listNameFilter: listNameFilter,
        contactFilter: contactFilter,
        emailFilter: emailFilter,
        mobileFilter: mobileFilter,
        paymentMethodFilter: paymentMethodFilter,
        paymentCycleFilter: paymentCycleFilter,
      };

      const response = await getClients(params);

      setClients(response.clients);
      setPagination(response.pagination);
    } catch (err) {
      console.error("Error fetching clients:", err);
      setError(t("clientManagement.list.messages.fetchFailed"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dependency list kept as before the split (R-6s)
  }, [
    pagination.page,
    pagination.limit,
    searchTerm,
    companyNameFilter,
    shortCodeFilter,
    listNameFilter,
    contactFilter,
    emailFilter,
    mobileFilter,
    paymentMethodFilter,
    paymentCycleFilter,
  ]);

  return { fetchClients };
}
