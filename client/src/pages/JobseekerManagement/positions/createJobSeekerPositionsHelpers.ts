import { formatCalendarDate } from "../../../utils/dateUtils";
import {
  assignmentBadgeClass,
  assignmentStatusText,
  formatAssignmentDuration,
} from "../assignmentDisplay";
import { CandidateAssignment } from "../../../services/api/position";
import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";

export function createJobSeekerPositionsHelpers(
  ctx: ReturnType<typeof useJobSeekerPositionsState>
) {
  const { language, setFilters, setPagination, statusCounts, t } = ctx;
  const getStatusCounts = () => {
    // Use the status counts from the API response instead of calculating client-side
    return {
      all: statusCounts.total,
      current: statusCounts.active,
      past: statusCounts.completed,
      future: statusCounts.upcoming,
    };
  };

  const formatDate = (dateString: string) => {
    return formatCalendarDate(dateString, "short", "N/A", language);
  };

  const formatDuration = (startDate: string, endDate?: string) =>
    formatAssignmentDuration(startDate, endDate, t);

  const getStatusBadgeClass = (assignment: CandidateAssignment) =>
    assignmentBadgeClass(assignment);

  const getStatusText = (assignment: CandidateAssignment) =>
    assignmentStatusText(assignment, t);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, currentPage: 1 })); // Reset to first page
  };

  const clearFilters = () => {
    setFilters({
      status: "all",
      search: "",
      employmentType: "all",
      positionCategory: "all",
    });
  };

  const counts = getStatusCounts();

  return {
    getStatusCounts,
    formatDate,
    formatDuration,
    getStatusBadgeClass,
    getStatusText,
    handleFilterChange,
    clearFilters,
    counts,
  };
}
