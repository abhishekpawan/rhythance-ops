import { useCallback } from "react";
import { getClients } from "../../../services/api/client";
import {
  getClientPositions,
  getPositionCandidates,
  getPositionAssignments,
} from "../../../services/api/position";
import { AssignedJobseeker } from "./positionMatchingTypes";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function usePositionMatchingFetch(
  ctx: ReturnType<typeof usePositionMatchingState>
) {
  const {
    availabilityFilter,
    experienceFilter,
    onlyAvailable,
    pagination,
    searchTerm,
    selectedPosition,
    setAssignedJobseekers,
    setAssignedJobseekersLoading,
    setCandidates,
    setCandidatesLoading,
    setClientLoading,
    setClients,
    setLoadingMessageIndex,
    setPagination,
    setPositions,
    setPositionsLoading,
    t,
    weekendAvailabilityOnly,
  } = ctx;
  // Fetch all clients for dropdown
  const fetchClients = useCallback(async () => {
    try {
      setClientLoading(true);
      const response = await getClients({ limit: 100000000 });
      setClients(response.clients);
    } catch (err) {
      console.error("Error fetching clients:", err);
    } finally {
      setClientLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch positions for selected client
  const fetchClientPositions = useCallback(async (clientId: string) => {
    try {
      setPositionsLoading(true);
      const response = await getClientPositions(clientId, { limit: 100000000 });
      // Exclude subcategory positions from matching
      setPositions(response.positions.filter((p: any) => !p.isSubcategory));
    } catch (err) {
      console.error("Error fetching client positions:", err);
      setPositions([]);
    } finally {
      setPositionsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch candidates for selected position
  const fetchCandidates = useCallback(async () => {
    if (!selectedPosition?.id) return;

    try {
      setCandidatesLoading(true);
      setLoadingMessageIndex(0);
      const data = await getPositionCandidates(selectedPosition.id, {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        experienceFilter,
        availabilityFilter,
        weekendAvailabilityFilter: weekendAvailabilityOnly ? "true" : "all",
        onlyAvailable: onlyAvailable.toString(),
        sortBy: "similarity",
        sortOrder: "desc",
      });
      setCandidates(data.candidates);
      setPagination(data.pagination);
    } catch (err) {
      console.error("Error fetching candidates:", err);
    } finally {
      setCandidatesLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedPosition?.id,
    pagination.page,
    pagination.limit,
    searchTerm,
    experienceFilter,
    availabilityFilter,
    weekendAvailabilityOnly,
    onlyAvailable,
  ]);

  // Fetch assigned jobseekers for a position
  const fetchAssignedJobseekers = useCallback(
    async (positionId: string) => {
      try {
        setAssignedJobseekersLoading(true);
        const response = await getPositionAssignments(positionId, {
          activeOnly: true,
        });

        if (response.success) {
          const assignedCandidates: AssignedJobseeker[] = (
            response.assignments || []
          ).map((assignment) => ({
            id: assignment.id,
            userId: assignment.candidate_id,
            name: assignment.jobseekerProfile
              ? `${assignment.jobseekerProfile.first_name} ${assignment.jobseekerProfile.last_name}`
              : t("positionMatching.notSpecified"),
            email:
              assignment.jobseekerProfile?.email ||
              t("positionMatching.notSpecified"),
            mobile: assignment.jobseekerProfile?.mobile || undefined,
            similarityScore: undefined,
          }));

          setAssignedJobseekers(assignedCandidates);
        } else {
          console.error("Failed to fetch position assignments");
          setAssignedJobseekers([]);
        }
      } catch (error) {
        console.error("Error fetching assigned jobseekers:", error);
        setAssignedJobseekers([]);
      } finally {
        setAssignedJobseekersLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  return {
    fetchClients,
    fetchClientPositions,
    fetchCandidates,
    fetchAssignedJobseekers,
  };
}
