import { getDisplayName, getDisplayLocation } from "./profileHelpers";
import { parseCalendarParts } from "../../../utils/dateUtils";
import { CandidateAssignment } from "../../../services/api/position";
import type { useProfileState } from "./useProfileState";

export function createProfileRenderHelpers(
  ctx: ReturnType<typeof useProfileState>
) {
  const { profile, t } = ctx;
  const renderDetailItem = (
    label: string,
    value?: string | number | boolean | null
  ) => {
    const displayValue =
      value === null || value === undefined || value === ""
        ? t("jobSeekerProfile.nA")
        : typeof value === "boolean"
          ? value
            ? t("jobSeekerProfile.yes")
            : t("jobSeekerProfile.no")
          : value;

    let finalDisplayValue: string | number = displayValue;
    if (
      typeof displayValue === "string" &&
      displayValue !== t("jobSeekerProfile.nA")
    ) {
      if (
        [
          t("jobSeekerProfile.licenseNumber"),
          t("jobSeekerProfile.passportNumber"),
          t("jobSeekerProfile.sinNumber"),
          t("jobSeekerProfile.businessNumber"),
        ].includes(label)
      ) {
        finalDisplayValue =
          displayValue.length > 20 ? "********" : displayValue;
      }
    }

    return (
      <div className="detail-item">
        <p className="detail-label">{label}:</p>
        <p className="detail-value">{finalDisplayValue}</p>
      </div>
    );
  };

  const displayName = getDisplayName(profile, t);
  const displayLocation = getDisplayLocation(profile);

  // Helper functions for rendering positions (the same words and rules as JobSeekerPositions)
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
    switch (assignment.status) {
      case "active":
        return t("jobSeekerProfile.statusActive");
      case "completed":
        return t("jobSeekerProfile.statusCompleted");
      case "upcoming":
        return t("jobSeekerProfile.statusUpcoming");
      default:
        return t("jobSeekerProfile.statusUnknown");
    }
  };

  return {
    renderDetailItem,
    displayName,
    displayLocation,
    formatDuration,
    getStatusBadgeClass,
    getStatusText,
  };
}
