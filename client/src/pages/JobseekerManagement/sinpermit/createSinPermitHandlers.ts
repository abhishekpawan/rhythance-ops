import { createPagingHandlers } from "../jobseekerPaging";
import { profileDay } from "../profileDates";
import type { useSinPermitState } from "./useSinPermitState";

export function createSinPermitHandlers(
  ctx: ReturnType<typeof useSinPermitState>
) {
  const {
    language,
    navigate,
    setEmailFilter,
    setNameFilter,
    setPagination,
    setPhoneFilter,
    setSearchTerm,
    setSinExpiryFilter,
    setSinExpiryStatusFilter,
    setSinNumberFilter,
    setWorkPermitExpiryFilter,
    setWorkPermitExpiryStatusFilter,
    setWorkPermitUciFilter,
    t,
  } = ctx;
  const handleViewProfile = (id: string) => {
    navigate(`/jobseekers/${id}`);
  };

  // Helper to reset all filters
  const resetFilters = () => {
    setSearchTerm("");
    setNameFilter("");
    setEmailFilter("");
    setPhoneFilter("");
    setSinNumberFilter("");
    setSinExpiryFilter("");
    setWorkPermitUciFilter("");
    setWorkPermitExpiryFilter("");
    setSinExpiryStatusFilter("all");
    setWorkPermitExpiryStatusFilter("all");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const { handlePageChange, handleLimitChange } =
    createPagingHandlers(setPagination);

  // Format date for display
  const formatDate = (dateString?: string) => {
    return profileDay(dateString, language, t("sinWorkPermitManagement.na"));
  };

  return {
    handleViewProfile,
    resetFilters,
    handlePageChange,
    handleLimitChange,
    formatDate,
  };
}
