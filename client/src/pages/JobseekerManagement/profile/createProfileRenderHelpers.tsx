import { getDisplayName, getDisplayLocation } from "./profileHelpers";
import {
  assignmentBadgeClass,
  assignmentStatusText,
  formatAssignmentDuration,
} from "../assignmentDisplay";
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

  // Helper functions for rendering positions (written once with JobSeekerPositions, in assignmentDisplay.ts)
  const formatDuration = (startDate: string, endDate?: string) =>
    formatAssignmentDuration(startDate, endDate, t);
  const getStatusBadgeClass = (assignment: CandidateAssignment) =>
    assignmentBadgeClass(assignment);
  const getStatusText = (assignment: CandidateAssignment) =>
    assignmentStatusText(assignment, t);

  return {
    renderDetailItem,
    displayName,
    displayLocation,
    formatDuration,
    getStatusBadgeClass,
    getStatusText,
  };
}
