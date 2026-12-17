import type { useProfileState } from "./useProfileState";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";
import type { createProfileStatusHandlers } from "./createProfileStatusHandlers";

export function ProfileMeta(
  props: Pick<ReturnType<typeof useProfileState>, "t"> & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<ReturnType<typeof createProfileRenderHelpers>, "renderDetailItem"> &
    Pick<ReturnType<typeof createProfileStatusHandlers>, "formatDate">
) {
  const { formatDate, profile, renderDetailItem, t } = props;
  return (
    <>
      <div className="meta-section section-card">
        <h2 className="section-title">
          {t("jobSeekerProfile.metaInformation")}
        </h2>
        <div className="detail-group">
          {profile.creatorDetails ? (
            <div className="detail-section">
              <h3>{t("jobSeekerProfile.createdBy")}</h3>
              {renderDetailItem(
                t("jobSeekerProfile.name"),
                profile.creatorDetails.name
              )}
              {renderDetailItem(
                t("jobSeekerProfile.email"),
                profile.creatorDetails.email
              )}
              {renderDetailItem(
                t("jobSeekerProfile.userType"),
                profile.creatorDetails.userType
              )}
              {renderDetailItem(
                t("jobSeekerProfile.accountCreatedAt"),
                formatDate(profile.creatorDetails.createdAt)
              )}
            </div>
          ) : null}

          {profile.updaterDetails ? (
            <div className="detail-section">
              <h3>{t("jobSeekerProfile.lastUpdatedBy")}</h3>
              {renderDetailItem(
                t("jobSeekerProfile.name"),
                profile.updaterDetails.name
              )}
              {renderDetailItem(
                t("jobSeekerProfile.email"),
                profile.updaterDetails.email
              )}
              {renderDetailItem(
                t("jobSeekerProfile.userType"),
                profile.updaterDetails.userType
              )}
              {renderDetailItem(
                t("jobSeekerProfile.lastUpdatedAt"),
                formatDate(profile.updaterDetails.updatedAt)
              )}
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
