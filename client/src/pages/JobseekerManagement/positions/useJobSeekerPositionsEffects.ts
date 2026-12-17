import { useEffect } from "react";
import { PositionStatus } from "./positionsTypes";
import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";
import type { createJobSeekerPositionsFetchers } from "./createJobSeekerPositionsFetchers";

export function useJobSeekerPositionsEffects(
  ctx: ReturnType<typeof useJobSeekerPositionsState> &
    ReturnType<typeof createJobSeekerPositionsFetchers>
) {
  const {
    activeTab,
    fetchAssignments,
    fetchProfileId,
    filters,
    location,
    pagination,
    profileId,
    setActiveTab,
    setFilters,
    t,
    user,
  } = ctx;
  // --- New: Initialize filters and active tab from query params on mount ---
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const statusParam = params.get("status") || "all";
    const validTabs: PositionStatus[] = ["all", "current", "past", "future"];
    setFilters({
      status: statusParam,
      search: params.get("search") || "",
      employmentType: params.get("employmentType") || "all",
      positionCategory: params.get("positionCategory") || "all",
    });
    if (validTabs.includes(statusParam as PositionStatus)) {
      setActiveTab(statusParam as PositionStatus);
    } else {
      setActiveTab("all");
    }
    // Example: How to use filter params in the URL
    //
    //   /jobseeker-positions?status=current&search=driver&employmentType=Full-Time&positionCategory=AZ
    //
    // Any combination of these params can be used to pre-populate filters and tab on page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);
  // --- End new code ---

  useEffect(() => {
    if (user) {
      // Get profile ID from user metadata or fetch from API
      fetchProfileId();
    }
  }, [user]);

  useEffect(() => {
    if (profileId) {
      fetchAssignments(1);
    }
  }, [profileId]);

  useEffect(() => {
    fetchAssignments(pagination.currentPage);
  }, [pagination.currentPage]);

  // Reset to first page when filters change
  useEffect(() => {
    fetchAssignments(1); // Reset to first page when filters change
  }, [
    profileId,
    activeTab,
    filters.search,
    filters.employmentType,
    filters.positionCategory,
    t,
  ]);

  // Note: The API only supports basic pagination and status filtering
  // Search, employment type, and position category filters are handled client-side
  // This means all data is fetched and filtered in the frontend

  return {};
}
