import { ClientData } from "../../../services/api/client";
import { clientFieldValue } from "../clientFieldValue";
import { createPagingHandlers } from "../clientPaging";
import type { useClientListState } from "./useClientListState";

export function createListFilters(ctx: ReturnType<typeof useClientListState>) {
  const {
    setCompanyNameFilter,
    setContactFilter,
    setEmailFilter,
    setListNameFilter,
    setMobileFilter,
    setPagination,
    setPaymentCycleFilter,
    setPaymentMethodFilter,
    setSearchTerm,
    setShortCodeFilter,
  } = ctx;
  const getFieldValue = (
    client: ClientData,
    field: keyof ClientData
  ): string => {
    const value = clientFieldValue(client, field);

    if (value === null || value === undefined) {
      return "N/A";
    }

    return String(value);
  };

  // Utility functions
  const resetFilters = () => {
    setSearchTerm("");
    setCompanyNameFilter("");
    setShortCodeFilter("");
    setListNameFilter("");
    setContactFilter("");
    setEmailFilter("");
    setMobileFilter("");
    setPaymentMethodFilter("");
    setPaymentCycleFilter("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const { handlePageChange, handleLimitChange } =
    createPagingHandlers(setPagination);

  return {
    getFieldValue,
    resetFilters,
    handlePageChange,
    handleLimitChange,
  };
}
