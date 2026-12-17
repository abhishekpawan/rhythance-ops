import {
  formatCalendarDate,
  parseCalendarParts,
} from "../../../utils/dateUtils";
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

  const formatDuration = (startDate: string, endDate?: string) => {
    const startParts = parseCalendarParts(startDate);
    const endParts = parseCalendarParts(endDate);
    const start = startParts
      ? new Date(startParts.year, startParts.month - 1, startParts.day)
      : new Date();
    const end = endParts
      ? new Date(endParts.year, endParts.month - 1, endParts.day)
      : new Date();
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 30) {
      return diffDays === 1
        ? t("jobSeekerPositions.duration.days", { count: diffDays })
        : t("jobSeekerPositions.duration.days_plural", { count: diffDays });
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return months === 1
        ? t("jobSeekerPositions.duration.months", { count: months })
        : t("jobSeekerPositions.duration.months_plural", { count: months });
    } else {
      const years = Math.floor(diffDays / 365);
      return years === 1
        ? t("jobSeekerPositions.duration.years", { count: years })
        : t("jobSeekerPositions.duration.years_plural", { count: years });
    }
  };

  const getStatusBadgeClass = (assignment: CandidateAssignment) => {
    // Map backend status to CSS class names
    const statusMap = {
      active: "current",
      completed: "past",
      upcoming: "future",
    };
    const cssStatus =
      statusMap[assignment.status as keyof typeof statusMap] ||
      assignment.status;
    return `jsp-status-badge ${cssStatus}`;
  };

  const getStatusText = (assignment: CandidateAssignment) => {
    // Use the assignment status directly from the backend
    switch (assignment.status) {
      case "active":
        return t("jobSeekerPositions.status.active");
      case "completed":
        return t("jobSeekerPositions.status.completed");
      case "upcoming":
        return t("jobSeekerPositions.status.upcoming");
      default:
        return assignment.status || t("jobSeekerPositions.status.unknown");
    }
  };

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
