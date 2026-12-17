import { profileNeedsAttention } from "./profileHelpers";
import {
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Pencil,
  Trash2,
} from "lucide-react";
import { hasAnyExactAccessRole } from "../../../lib/auth";
import type { useProfileState } from "./useProfileState";
import type { createProfileStatusHandlers } from "./createProfileStatusHandlers";
import type { createProfileActions } from "./createProfileActions";

export function ProfileBanner(
  props: Pick<
    ReturnType<typeof useProfileState>,
    "t" | "isAdmin" | "isRecruiter" | "isActivating" | "user"
  > & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<ReturnType<typeof createProfileStatusHandlers>, "getStatusIcon"> &
    Pick<
      ReturnType<typeof createProfileActions>,
      | "handleActivateProfile"
      | "openStatusModal"
      | "handleEditProfile"
      | "handleDeleteProfile"
    >
) {
  const {
    getStatusIcon,
    handleActivateProfile,
    handleDeleteProfile,
    handleEditProfile,
    isActivating,
    isAdmin,
    isRecruiter,
    openStatusModal,
    profile,
    t,
    user,
  } = props;
  return (
    <>
      <div className="profile-banner">
        <div className="profile-banner-status-container">
          <div
            className={`profile-status ${
              profile?.verificationStatus || "pending"
            }`}
          >
            {getStatusIcon()}
            <span
              className={`status-text ${
                profile?.verificationStatus || "pending"
              }`}
            >
              {profile?.verificationStatus
                ? `${t("jobSeekerProfile.status", {
                    status:
                      profile.verificationStatus.charAt(0).toUpperCase() +
                      profile.verificationStatus.slice(1),
                  })}`
                : `${t("jobSeekerProfile.status", {
                    status: t("jobSeekerProfile.pending"),
                  })}`}
            </span>
          </div>
          {profileNeedsAttention(profile) && (
            <div className="profile-status need-attention">
              <AlertTriangle className="status-icon need-attention" size={16} />
              <span className="status-text need-attention">
                {t("jobSeekerProfile.needsAttention")}
              </span>
            </div>
          )}
        </div>
        <div className="profile-actions-container">
          {(isAdmin || isRecruiter) && (
            <>
              {profile?.isInactive && (
                <div className="profile-actions">
                  <button
                    className="action-icon-btn update-status-btn"
                    onClick={handleActivateProfile}
                    title={t("jobSeekerProfile.markActive")}
                    aria-label={t("jobSeekerProfile.markActive")}
                    disabled={isActivating}
                  >
                    <span className="status-text">
                      {isActivating
                        ? t("jobSeekerProfile.activating")
                        : t("jobSeekerProfile.markActive")}
                    </span>
                    <CheckCircle size={16} className="icon" />
                  </button>
                </div>
              )}
              <div className="profile-actions">
                <button
                  className="action-icon-btn update-status-btn"
                  onClick={openStatusModal}
                  title={t("jobSeekerProfile.updateStatus")}
                  aria-label={t("jobSeekerProfile.updateStatus")}
                >
                  <span className="status-text">
                    {t("jobSeekerProfile.updateStatus")}
                  </span>{" "}
                  <RefreshCw size={16} className="icon" />
                </button>
              </div>
            </>
          )}
          <div className="profile-actions">
            <button
              className="action-icon-btn edit-btn"
              onClick={handleEditProfile}
              title={t("jobSeekerProfile.editProfile")}
              aria-label={t("jobSeekerProfile.editProfile")}
            >
              <Pencil size={20} className="icon" />
            </button>
            {hasAnyExactAccessRole(user, [
              "admin",
              "recruiter_manager",
              "recruiter_director",
            ]) && (
              <button
                className="action-icon-btn delete-btn"
                onClick={handleDeleteProfile}
                title={t("jobSeekerProfile.deleteProfile")}
                aria-label={t("jobSeekerProfile.deleteProfile")}
              >
                <Trash2 size={20} className="icon" />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
