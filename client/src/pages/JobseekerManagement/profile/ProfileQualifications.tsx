import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import type { useProfileState } from "./useProfileState";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";

export function ProfileQualifications(
  props: Pick<ReturnType<typeof useProfileState>, "t"> & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<ReturnType<typeof createProfileRenderHelpers>, "renderDetailItem">
) {
  const { profile, renderDetailItem, t } = props;
  return (
    <>
      <div className="qualifications-section section-card">
        <h2 className="section-title">
          {t("jobSeekerProfile.qualifications")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("jobSeekerProfile.workPreference"),
            profile?.workPreference
          )}
          {renderDetailItem(t("jobSeekerProfile.bio"), profile?.bio)}
          {renderDetailItem(
            t("jobSeekerProfile.licenseType"),
            jobseekerOptionLabel("licenseType", profile?.licenseType, t)
          )}
          {renderDetailItem(
            t("jobSeekerProfile.experience"),
            jobseekerOptionLabel("experience", profile?.experience, t)
          )}
          {renderDetailItem(
            t("jobSeekerProfile.manualDriving"),
            jobseekerOptionLabel("manualDriving", profile?.manualDriving, t)
          )}
          {renderDetailItem(
            t("jobSeekerProfile.availability"),
            jobseekerOptionLabel("availability", profile?.availability, t)
          )}
          {renderDetailItem(
            t("jobSeekerProfile.weekendAvailability"),
            profile?.weekendAvailability
          )}
        </div>
      </div>
    </>
  );
}
