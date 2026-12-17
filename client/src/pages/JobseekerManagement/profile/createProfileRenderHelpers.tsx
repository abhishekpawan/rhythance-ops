import { getDisplayName, getDisplayLocation } from "./profileHelpers";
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

  // Helper functions for rendering positions (copied from JobSeekerPositions)
  const formatDuration = (startDate: string, endDate?: string) => {
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date();
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays < 30) {
      return `${diffDays} days`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} month${months > 1 ? "s" : ""}`;
    } else {
      const years = Math.floor(diffDays / 365);
      return `${years} year${years > 1 ? "s" : ""}`;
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
