import { useEffect } from "react";
import { getDropdownOptions } from "../../../services/api/dropdownOptions";
import type { useClientListState } from "./useClientListState";
import type { useClientFetch } from "./useClientFetch";
import type { useClientListHooks } from "./useClientListHooks";

export function useClientListEffects(
  ctx: ReturnType<typeof useClientListState> &
    ReturnType<typeof useClientFetch> &
    ReturnType<typeof useClientListHooks>
) {
  const {
    companyNameFilter,
    contactFilter,
    emailFilter,
    fetchClients,
    listNameFilter,
    location,
    mobileFilter,
    pagination,
    paymentCycleFilter,
    paymentMethodFilter,
    searchTerm,
    setCompanyNameFilter,
    setContactFilter,
    setEmailFilter,
    setListNameFilter,
    setListNameFilterOptions,
    setMobileFilter,
    setPagination,
    setPaymentCycleFilter,
    setPaymentMethodFilter,
    setSearchTerm,
    setShortCodeFilter,
    shortCodeFilter,
  } = ctx;
  useEffect(() => {
    getDropdownOptions("list_name")
      .then((opts) => setListNameFilterOptions(opts.map((o) => o.name)))
      .catch(() => setListNameFilterOptions([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dependency list kept as before the split (R-6s)
  }, []);

  // Debounced fetch effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchClients();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [fetchClients]);

  // Reset to first page when filters change
  useEffect(() => {
    if (pagination.page !== 1) {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }
  }, [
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

  // --- New: Initialize filters from query params on mount ---
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearchTerm(params.get("searchTerm") || "");
    setCompanyNameFilter(params.get("companyName") || "");
    setShortCodeFilter(params.get("shortCode") || "");
    setListNameFilter(params.get("listName") || "");
    setContactFilter(params.get("contact") || "");
    setEmailFilter(params.get("email") || "");
    setMobileFilter(params.get("mobile") || "");
    setPaymentMethodFilter(params.get("paymentMethod") || "");
    setPaymentCycleFilter(params.get("paymentCycle") || "");
    // Example: How to use filter params in the URL
    //
    //   /client-management/list?searchTerm=Acme&companyName=Acme%20Corp&shortCode=ACM&listName=Preferred&contact=John%20Doe&email=acme%40email.com&mobile=1234567890&paymentMethod=Wire&paymentCycle=Monthly
    //
    // Any combination of these params can be used to pre-populate filters on page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dependency list kept as before the split (R-6s)
  }, [location.search]);
  // --- End new code ---

  return {};
}
