import { useEffect } from "react";
import { readAddressFilters } from "./positionManagementAddress";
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

  // The filters follow the address when it changes while the list is open (their first values came from the address, so on
  // mount this changes nothing)
  useEffect(() => {
    const filters = readAddressFilters(location.search);
    setSearchTerm(filters.searchTerm);
    setPositionIdFilter(filters.positionIdFilter);
    setPositionNumberFilter(filters.positionNumberFilter);
    setTitleFilter(filters.titleFilter);
    setClientFilter(filters.clientFilter);
    setLocationFilter(filters.locationFilter);
    setEmploymentTermFilter(filters.employmentTermFilter);
    setEmploymentTypeFilter(filters.employmentTypeFilter);
    setPositionCategoryFilter(filters.positionCategoryFilter);
    setExperienceFilter(filters.experienceFilter);
    setShowOnPortalFilter(filters.showOnPortalFilter);
    setDateFilter(filters.dateFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  return {};
}
