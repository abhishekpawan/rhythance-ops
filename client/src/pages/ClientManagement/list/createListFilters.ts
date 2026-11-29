import { ClientData } from "../../../services/api/client";
import { clientFieldValue } from "../clientFieldValue";
import { createPagingHandlers } from "../clientPaging";
import type { useClientListState } from "./useClientListState";
import type { useClientListHooks } from "./useClientListHooks";

export function createListFilters(
  ctx: ReturnType<typeof useClientListState> &
    Pick<ReturnType<typeof useClientListHooks>, "t">
) {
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
    t,
  } = ctx;
  const getFieldValue = (
    client: ClientData,
    field: keyof ClientData
  ): string => {
    const value = clientFieldValue(client, field);

    if (value === null || value === undefined) {
      return t("common.notAvailable");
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
