import { useEffect } from "react";
import {
  getPosition,
  getPositionAssignments,
} from "../../../services/api/position";
import type { usePositionViewState } from "./usePositionViewState";
import type { createPositionViewConvert } from "./createPositionViewConvert";

export function usePositionViewLoad(
  ctx: ReturnType<typeof usePositionViewState> &
    ReturnType<typeof createPositionViewConvert>
) {
  const {
    convertToCamelCase,
    id,
    setAssignedJobseekers,
    setAssignedJobseekersLoading,
    setError,
    setLoading,
    setPosition,
    t,
  } = ctx;
  useEffect(() => {
    const fetchPositionAndAssignments = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const fetchedPosition = await getPosition(id);
        const convertedPosition = convertToCamelCase(
          fetchedPosition as unknown as Record<string, unknown>
        );
        setPosition(convertedPosition);
        // Fetch assigned jobseekers using getPositionAssignments
        setAssignedJobseekersLoading(true);
        try {
          const response = await getPositionAssignments(id, {
            activeOnly: true,
          });
          if (response.success) {
            const assigned = (response.assignments || []).map((assignment) => ({
              id: assignment.id,
              name: assignment.jobseekerProfile
                ? `${assignment.jobseekerProfile.first_name} ${assignment.jobseekerProfile.last_name}`
                : "Unknown",
              email: assignment.jobseekerProfile?.email || "N/A",
              mobile: assignment.jobseekerProfile?.mobile || undefined,
              isInactive: assignment.jobseekerProfile?.is_inactive || false,
            }));
            setAssignedJobseekers(assigned);
          } else {
            setAssignedJobseekers([]);
          }
        } catch (err) {
          setAssignedJobseekers([]);
        } finally {
          setAssignedJobseekersLoading(false);
        }
      } catch (err) {
        console.error("Error fetching position:", err);
        const errorMessage =
          err instanceof Error
            ? err.message
            : t("positionManagement.failedToLoadPosition");
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };
    fetchPositionAndAssignments();
  }, [id]);

  return {};
}
