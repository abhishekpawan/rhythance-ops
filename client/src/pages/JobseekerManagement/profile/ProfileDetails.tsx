import { StatusBadge } from "../../../components/StatusBadge";
import { getSinExpiryAlert, getWorkPermitExpiryAlert } from "./profileHelpers";
import { User } from "lucide-react";
import type { createRejectionReason } from "./createRejectionReason";
import type { useProfileState } from "./useProfileState";
import type { createProfileStatusHandlers } from "./createProfileStatusHandlers";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";

export function ProfileDetails(
  props: Pick<
    ReturnType<typeof createRejectionReason>,
    "renderRejectionReason"
  > &
    Pick<ReturnType<typeof useProfileState>, "t"> & {
      profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
    } & Pick<ReturnType<typeof createProfileStatusHandlers>, "formatDate"> &
    Pick<
      ReturnType<typeof createProfileRenderHelpers>,
      "displayName" | "renderDetailItem" | "displayLocation"
    >
) {
  const {
    displayLocation,
    displayName,
    formatDate,
    profile,
    renderDetailItem,
    renderRejectionReason,
    t,
  } = props;
  return (
    <>
      <div className="profile-details">
        {renderRejectionReason()}

        {/* SIN Expiry Alert */}
        {(() => {
          const sinAlert = getSinExpiryAlert(profile, t);
          if (!sinAlert) return null;

          return (
            <div className={`sin-expiry-alert ${sinAlert.type}`}>
              <div className="sin-alert-icon">{sinAlert.icon}</div>
              <div className="sin-alert-content">
                <div className="sin-alert-message">{sinAlert.message}</div>
                <div className="sin-alert-details">
                  {t("jobSeekerProfile.sinExpiry", {
                    date: formatDate(profile.sinExpiry, false),
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Work Permit Expiry Alert */}
        {(() => {
          const workPermitAlert = getWorkPermitExpiryAlert(profile, t);
          if (!workPermitAlert) return null;

          return (
            <div className={`sin-expiry-alert ${workPermitAlert.type}`}>
              <div className="sin-alert-icon">{workPermitAlert.icon}</div>
              <div className="sin-alert-content">
                <div className="sin-alert-message">
                  {workPermitAlert.message}
                </div>
                <div className="sin-alert-details">
                  {t("jobSeekerProfile.workPermitExpiryLabel", {
                    date: formatDate(profile.workPermitExpiry, false),
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        <div className="profile-avatar-container">
          <div className="profile-avatar">
            <User size={40} />
          </div>
          <h1 className="profile-name">
            {displayName}
            {profile.isInactive && (
              <StatusBadge
                variant="plain"
                baseClass="inactive-badge"
                tone="inactive-badge-lg"
                label={t("jobseekerManagement.status.inactive")}
              />
            )}
          </h1>
        </div>
        <div className="profile-info-header">
          <div className="profile-info-details">
            {renderDetailItem(
              t("jobSeekerProfile.employeeId"),
              profile.employeeId
            )}
            {renderDetailItem(t("jobSeekerProfile.email"), profile.email)}
            {renderDetailItem(
              t("jobSeekerProfile.billingEmail"),
              profile.billingEmail
            )}
            {renderDetailItem(t("jobSeekerProfile.mobile"), profile.mobile)}
          </div>
          <div className="profile-info-details">
            {renderDetailItem(t("jobSeekerProfile.location"), displayLocation)}
            {renderDetailItem(
              t("jobSeekerProfile.joined"),
              formatDate(profile.createdAt)
            )}
          </div>
          <div className="profile-info-details">
            {renderDetailItem(
              t("jobSeekerProfile.lastUpdated"),
              formatDate(profile.updatedAt)
            )}
            {renderDetailItem(
              t("jobSeekerProfile.dob"),
              formatDate(profile.dob, false)
            )}
          </div>
        </div>
      </div>
    </>
  );
}
