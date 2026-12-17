import { EmptyState } from "../../../components/EmptyState";
import { getClickableRowProps } from "../../../hooks/useClickableTableRow";
import { profileMoment } from "../profileDates";
import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import { Eye, Pencil, Trash2 } from "lucide-react";
import type { useManagementState } from "./useManagementState";
import type { createManagementHelpers } from "./createManagementHelpers";
import type { createManagementHandlers } from "./createManagementHandlers";

export function ManagementTableBody(
  props: Pick<
    ReturnType<typeof useManagementState>,
    | "loading"
    | "pagination"
    | "profiles"
    | "t"
    | "canDeleteProfiles"
    | "language"
  > &
    Pick<
      ReturnType<typeof createManagementHelpers>,
      "getEffectiveStatus" | "getStatusIcon" | "formatStatusLabel"
    > &
    Pick<
      ReturnType<typeof createManagementHandlers>,
      "handleViewProfile" | "handleEditClick" | "handleDeleteClick"
    >
) {
  const {
    canDeleteProfiles,
    formatStatusLabel,
    getEffectiveStatus,
    getStatusIcon,
    handleDeleteClick,
    handleEditClick,
    handleViewProfile,
    language,
    loading,
    pagination,
    profiles,
    t,
  } = props;
  return (
    <>
      <tbody>
        {loading ? (
          // Skeleton loading rows
          <>
            {Array.from({ length: pagination.limit }, (_, index) => (
              <tr key={`skeleton-${index}`} className="skeleton-row">
                {/* Status skeleton - needs special styling */}
                <td className="skeleton-cell">
                  <div className="skeleton-status">
                    <div className="skeleton-icon skeleton-status-icon"></div>
                    <div className="skeleton-badge skeleton-status-text"></div>
                  </div>
                </td>

                {/* Activity status skeleton */}
                <td className="skeleton-cell">
                  <div className="skeleton-status">
                    <div className="skeleton-badge skeleton-status-text"></div>
                  </div>
                </td>

                {/* Regular columns - using generic skeleton-text */}
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>

                {/* Date skeleton */}
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>

                {/* Actions skeleton - needs special styling */}
                <td className="skeleton-cell">
                  <div className="skeleton-actions">
                    <div className="skeleton-icon skeleton-action-btn"></div>
                    <div className="skeleton-icon skeleton-action-btn"></div>
                  </div>
                </td>
              </tr>
            ))}
          </>
        ) : profiles.length === 0 ? (
          <tr>
            <td colSpan={10} className="empty-state-cell">
              <EmptyState
                className="empty-state"
                description={t("jobseekerManagement.emptyState.noProfiles")}
              />
            </td>
          </tr>
        ) : (
          profiles.map((profile) => {
            const effectiveStatus = getEffectiveStatus(profile);
            return (
              <tr
                key={profile.id}
                {...getClickableRowProps(() => handleViewProfile(profile.id))}
                className={profile.isInactive ? "inactive-row" : ""}
              >
                <td className="status-cell">
                  <span className="status-display">
                    {getStatusIcon(effectiveStatus)}
                    <span className={`status-text ${effectiveStatus}`}>
                      {formatStatusLabel(effectiveStatus)}
                    </span>
                  </span>
                </td>
                <td className="status-cell">
                  {profile.isInactive ? (
                    <span className="inactive-badge">
                      {t("jobseekerManagement.status.inactive")}
                    </span>
                  ) : (
                    <span className="active-badge">
                      {t("jobseekerManagement.status.active")}
                    </span>
                  )}
                </td>
                <td className="name-cell">{profile.name}</td>
                <td className="email-cell">{profile.email}</td>
                <td className="phone-cell">
                  {profile.phoneNumber || t("jobseekerManagement.na")}
                </td>
                <td className="location-cell">
                  {profile.location || t("jobseekerManagement.na")}
                </td>
                <td className="employee-id-cell">
                  {profile.employeeId || t("jobseekerManagement.na")}
                </td>
                <td className="experience-cell">
                  {jobseekerOptionLabel("experience", profile.experience, t)}
                </td>
                <td className="date-cell">
                  {profileMoment(profile.createdAt, language)}
                </td>

                <td className="actions-cell">
                  <div className="action-buttons">
                    <button
                      className="action-icon-btn view-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewProfile(profile.id);
                      }}
                      title={t("jobseekerManagement.actions.viewProfile")}
                      aria-label={t("jobseekerManagement.actions.viewProfile")}
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      className="action-icon-btn edit-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditClick(profile);
                      }}
                      title={t("jobseekerManagement.actions.editProfile")}
                      aria-label={t("jobseekerManagement.actions.editProfile")}
                    >
                      <Pencil size={16} />
                    </button>
                    {canDeleteProfiles && (
                      <button
                        className="action-icon-btn delete-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(profile);
                        }}
                        title={t("jobseekerManagement.actions.deleteProfile")}
                        aria-label={t(
                          "jobseekerManagement.actions.deleteProfile"
                        )}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </>
  );
}
