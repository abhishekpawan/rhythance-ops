import { useCallback } from "react";
import {
  PositionCandidate,
  assignCandidateToPosition,
  removeCandidateFromPosition,
} from "../../../services/api/position";
import { positionHasEnded } from "../../../utils/positionEnded";
import { positionDay } from "../positionDates";
import { DropdownOption } from "../../../components/CustomDropdown";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingFetch } from "./usePositionMatchingFetch";
import type { usePositionMatchingStatus } from "./usePositionMatchingStatus";
import type { usePositionMatchingOptions } from "./usePositionMatchingOptions";

export function usePositionMatchingHandlers(
  ctx: ReturnType<typeof usePositionMatchingState> &
    ReturnType<typeof usePositionMatchingFetch> &
    ReturnType<typeof usePositionMatchingStatus> &
    ReturnType<typeof usePositionMatchingOptions>
) {
  const {
    assignedJobseekers,
    canRemoveAssignedJobseekers,
    clients,
    fetchAssignedJobseekers,
    language,
    pagination,
    positions,
    selectedPosition,
    setAssignedJobseekers,
    setAssignmentLoading,
    setAvailabilityFilter,
    setExperienceFilter,
    setPagination,
    setSelectedClient,
    setSelectedPosition,
    setStatusWithTimeout,
    t,
  } = ctx;
  // Handle position selection
  const handlePositionSelect = useCallback(
    async (positionId: string) => {
      const position = positions.find((p) => p.id === positionId);
      setSelectedPosition(position || null);

      if (position?.id) {
        await fetchAssignedJobseekers(position.id);
      } else {
        setAssignedJobseekers([]);
      }

      setPagination((prev) => ({ ...prev, page: 1 }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [positions, fetchAssignedJobseekers]
  );

  // Handle candidate assignment
  const handleAssignCandidate = useCallback(
    async (candidate: PositionCandidate, sendEmail: boolean = true) => {
      if (!selectedPosition?.id) return;

      if (
        assignedJobseekers.length >= (selectedPosition.numberOfPositions || 1)
      ) {
        setStatusWithTimeout(
          t("positionMatching.errors.allPositionsFilled"),
          "error"
        );
        return;
      }

      setAssignmentLoading(candidate.candidateId);
      try {
        if (!selectedPosition.id || !selectedPosition.startDate) {
          throw new Error("Missing required position data");
        }

        const response = await assignCandidateToPosition(
          selectedPosition.id,
          candidate.candidateId,
          selectedPosition.startDate,
          selectedPosition.endDate || "",
          sendEmail
        );

        if (response.success) {
          await fetchAssignedJobseekers(selectedPosition.id);
          setStatusWithTimeout(
            t("positionMatching.messages.candidateAssignedSuccess", {
              candidateName: candidate.name,
            }),
            "success"
          );
        } else if (response.code === "ASSIGNMENT_OVERLAP") {
          // inbox 154: already on this position for some of these dates
          setStatusWithTimeout(
            t("positionMatching.errors.alreadyAssignedForDates", {
              candidateName: candidate.name,
            }),
            "error"
          );
        } else if (positionHasEnded(selectedPosition.endDate)) {
          // inbox 139: the server's own message ("Failed to create assignment") does not say why
          setStatusWithTimeout(
            t("positionMatching.errors.positionEnded", {
              date: positionDay(selectedPosition.endDate, language),
            }),
            "error"
          );
        } else {
          setStatusWithTimeout(
            response.message ||
              t("positionMatching.errors.assignCandidateFailed"),
            "error"
          );
        }
      } catch (error) {
        console.error("Error assigning candidate:", error);
        setStatusWithTimeout(
          t("positionMatching.errors.assignCandidateGeneric"),
          "error"
        );
      } finally {
        setAssignmentLoading(null);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      selectedPosition,
      assignedJobseekers.length,
      fetchAssignedJobseekers,
      setStatusWithTimeout,
      t,
    ]
  );

  // Handle candidate removal
  const handleRemoveCandidate = useCallback(
    async (candidateId: string, sendEmail: boolean = true) => {
      if (!selectedPosition?.id) return;
      if (!canRemoveAssignedJobseekers) {
        setStatusWithTimeout(
          t("positionMatching.errors.removeCandidateFailed"),
          "error"
        );
        return;
      }

      setAssignmentLoading(candidateId);

      try {
        const response = await removeCandidateFromPosition(
          selectedPosition.id,
          candidateId,
          sendEmail
        );

        if (response.success) {
          const removedCandidate = assignedJobseekers.find(
            (js) => js.userId === candidateId
          );

          await fetchAssignedJobseekers(selectedPosition.id);
          setStatusWithTimeout(
            t("positionMatching.messages.candidateRemovedSuccess", {
              candidateName:
                removedCandidate?.name || t("positionMatching.candidate"),
            }),
            "success"
          );
        } else {
          setStatusWithTimeout(
            response.message ||
              t("positionMatching.errors.removeCandidateFailed"),
            "error"
          );
        }
      } catch (error) {
        console.error("Error removing candidate:", error);
        setStatusWithTimeout(
          t("positionMatching.errors.removeCandidateGeneric"),
          "error"
        );
      } finally {
        setAssignmentLoading(null);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      canRemoveAssignedJobseekers,
      selectedPosition?.id,
      assignedJobseekers,
      fetchAssignedJobseekers,
      setStatusWithTimeout,
      t,
    ]
  );

  // Pagination handlers
  const handlePageChange = useCallback((newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLimitChange = useCallback((newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePreviousPage = useCallback(() => {
    if (pagination.hasPrevPage) {
      handlePageChange(pagination.page - 1);
    }
  }, [pagination.hasPrevPage, pagination.page, handlePageChange]);

  const handleNextPage = useCallback(() => {
    if (pagination.hasNextPage) {
      handlePageChange(pagination.page + 1);
    }
  }, [pagination.hasNextPage, pagination.page, handlePageChange]);

  const handlePositionSelectDropdown = useCallback(
    (option: DropdownOption) => {
      handlePositionSelect(option.value as string);
    },
    [handlePositionSelect]
  );

  const handleClientSelect = useCallback(
    (option: DropdownOption | DropdownOption[]) => {
      if (Array.isArray(option)) return;
      const client = clients.find((c) => c.id === option.id);
      setSelectedClient(client || null);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clients]
  );

  const handleExperienceFilterSelect = useCallback(
    (option: DropdownOption | DropdownOption[]) => {
      if (Array.isArray(option)) return;
      setExperienceFilter(option.value as string);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleAvailabilityFilterSelect = useCallback(
    (option: DropdownOption | DropdownOption[]) => {
      if (Array.isArray(option)) return;
      setAvailabilityFilter(option.value as string);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return {
    handlePositionSelect,
    handleAssignCandidate,
    handleRemoveCandidate,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
    handlePositionSelectDropdown,
    handleClientSelect,
    handleExperienceFilterSelect,
    handleAvailabilityFilterSelect,
  };
}
