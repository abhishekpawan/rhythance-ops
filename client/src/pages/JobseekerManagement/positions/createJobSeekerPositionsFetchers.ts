import {
  CandidateAssignmentFilters,
  getCandidateAssignments,
} from "../../../services/api/position";
import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";

export function createJobSeekerPositionsFetchers(
  ctx: ReturnType<typeof useJobSeekerPositionsState>
) {
  const {
    ITEMS_PER_PAGE,
    activeTab,
    filters,
    profileId,
    setAssignments,
    setError,
    setLoading,
    setPagination,
    setProfileId,
    setStatusCounts,
    t,
    user,
  } = ctx;
  const fetchProfileId = async () => {
    try {
      // For now, use the user ID as profile ID - this might need adjustment based on your data structure
      setProfileId(user?.id || null);
    } catch (error) {
      console.error("Error fetching profile ID:", error);
      setError(t("jobSeekerPositions.errorLoadingProfile"));
    }
  };

  const fetchAssignments = async (page: number = 1) => {
    if (!profileId) return;

    try {
      setLoading(true);
      setError(null);

      // Map frontend tab status to backend status
      let backendStatus: string | undefined;
      if (activeTab !== "all") {
        // Map frontend tabs to backend status values
        const statusMap = {
          current: "active",
          future: "upcoming",
          past: "completed",
        };
        backendStatus = statusMap[activeTab as keyof typeof statusMap];
      }
      // For 'all' tab, don't send status filter to get all assignments

      const filterParams: CandidateAssignmentFilters = {
        page,
        limit: ITEMS_PER_PAGE,
        // Send search filter to API
        search: filters.search || undefined,
        // Send employment type filter to API
        employmentType:
          filters.employmentType !== "all" ? filters.employmentType : undefined,
        // Send position category filter to API
        positionCategory:
          filters.positionCategory !== "all"
            ? filters.positionCategory
            : undefined,
        // Send mapped backend status
        status: backendStatus,
      };

      const response = await getCandidateAssignments(profileId, filterParams);

      // Set status counts and assignments from the API response
      setStatusCounts(response.statusCounts);
      setAssignments(response.assignments);

      // Map API pagination structure to local interface
      setPagination({
        currentPage: response.pagination.page,
        totalPages: response.pagination.totalPages,
        totalItems: response.pagination.total,
        itemsPerPage: response.pagination.limit,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("jobSeekerPositions.errorFetchingAssignments")
      );
      setAssignments([]);
      setPagination({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: ITEMS_PER_PAGE,
      });
    } finally {
      setLoading(false);
    }
  };

  return { fetchProfileId, fetchAssignments };
}
