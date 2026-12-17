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
  // Fetch jobseeker positions when profile is loaded
  useEffect(() => {
    const fetchAssignments = async (page = 1) => {
      if (!profile?.userId) return;
      setPositionsLoading(true);
      setPositionsError(null);
      try {
        const response = await getCandidateAssignments(profile.userId, {
          page,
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
    if (profile?.userId) {
      fetchAssignments(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.userId]);

  // Pagination handlers for positions
  const handlePositionsPageChange = (page: number) => {
    setPositionsPagination((prev) => ({ ...prev, currentPage: page }));
  };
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
