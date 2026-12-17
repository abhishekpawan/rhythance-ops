import { useEffect } from "react";
import { getCandidateAssignments } from "../../../services/api/position";
import type { useProfileState } from "./useProfileState";

export function useProfilePositions(ctx: ReturnType<typeof useProfileState>) {
  const {
    positionsPagination,
    profile,
    setAssignments,
    setPositionsError,
    setPositionsLoading,
    setPositionsPagination,
    t,
  } = ctx;
  // Pagination handlers for positions
  const handlePositionsPageChange = (page: number) => {
    setPositionsPagination((prev) => ({ ...prev, currentPage: page }));
  };
  // One request when the profile is loaded and one for each page change (the page starts at 1)
  useEffect(() => {
    if (profile?.userId) {
      const fetchAssignments = async () => {
        setPositionsLoading(true);
        setPositionsError(null);
        try {
          const response = await getCandidateAssignments(profile.userId, {
            page: positionsPagination.currentPage,
            limit: positionsPagination.itemsPerPage,
          });
          setAssignments(response.assignments);
          setPositionsPagination((prev) => ({
            ...prev,
            currentPage: response.pagination.page,
            totalPages: response.pagination.totalPages,
            totalItems: response.pagination.total,
            itemsPerPage: response.pagination.limit,
          }));
        } catch (err) {
          setPositionsError(
            err instanceof Error
              ? err.message
              : t("messages.failedToFetchPositions")
          );
          setAssignments([]);
          setPositionsPagination((prev) => ({
            ...prev,
            currentPage: 1,
            totalPages: 1,
            totalItems: 0,
          }));
        } finally {
          setPositionsLoading(false);
        }
      };
      fetchAssignments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positionsPagination.currentPage, profile?.userId]);

  return { handlePositionsPageChange };
}
