import { useEffect } from "react";
import type { usePositionManagementState } from "./usePositionManagementState";
import type { usePositionManagementFetch } from "./usePositionManagementFetch";

export function usePositionManagementEffects(
  ctx: ReturnType<typeof usePositionManagementState> &
    ReturnType<typeof usePositionManagementFetch>
) {
  const {
    clientFilter,
    dateFilter,
    employmentTermFilter,
    employmentTypeFilter,
    experienceFilter,
    fetchPositions,
    location,
    locationFilter,
    pagination,
    positionCategoryFilter,
    positionIdFilter,
    positionNumberFilter,
    searchTerm,
    setClientFilter,
    setDateFilter,
    setEmploymentTermFilter,
    setEmploymentTypeFilter,
    setExperienceFilter,
    setLocationFilter,
    setMessage,
    setPagination,
    setPositionCategoryFilter,
    setPositionIdFilter,
    setPositionNumberFilter,
    setSearchTerm,
    setShowOnPortalFilter,
    setTitleFilter,
    showOnPortalFilter,
    titleFilter,
  } = ctx;
  useEffect(() => {
    // Check for message in location state
    if (location.state?.message) {
      setMessage(location.state.message);

      // Clear the message from location state after displaying
      window.history.replaceState({}, document.title);

      // Auto-hide message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  useEffect(() => {
    fetchPositions();
  }, [fetchPositions]);

  // Reset to first page when filters change
  useEffect(() => {
    if (pagination.page !== 1) {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }
  }, [
    searchTerm,
    positionIdFilter,
    positionNumberFilter,
    titleFilter,
    clientFilter,
    locationFilter,
    employmentTermFilter,
    employmentTypeFilter,
    positionCategoryFilter,
    experienceFilter,
    showOnPortalFilter,
    dateFilter,
  ]);

  // --- New: Initialize filters from query params on mount ---
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearchTerm(params.get("search") || "");
    setPositionIdFilter(params.get("positionId") || "");
    setPositionNumberFilter(params.get("positionNumber") || "");
    setTitleFilter(params.get("title") || "");
    setClientFilter(params.get("client") || "");
    setLocationFilter(params.get("location") || "");
    setEmploymentTermFilter(params.get("employmentTerm") || "all");
    setEmploymentTypeFilter(params.get("employmentType") || "all");
    setPositionCategoryFilter(params.get("positionCategory") || "all");
    setExperienceFilter(params.get("experience") || "all");
    setShowOnPortalFilter(params.get("showOnPortal") || "all");
    setDateFilter(params.get("date") || "");
    // Example: How to use filter params in the URL
    //
    //   /position-management?search=Developer&positionId=POS123&positionNumber=P001&title=Frontend&client=Acme%20Corp&location=Toronto&employmentTerm=Full-Time&employmentType=Permanent&positionCategory=IT&experience=Senior&showOnPortal=true&date=2024-07-01
    //
    // Any combination of these params can be used to pre-populate filters on page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);
  // --- End new code ---

  return {};
}
