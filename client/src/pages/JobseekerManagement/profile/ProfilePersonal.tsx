import type { useProfileState } from "./useProfileState";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";
import type { createProfileStatusHandlers } from "./createProfileStatusHandlers";

export function ProfilePersonal(
  props: Pick<ReturnType<typeof useProfileState>, "t"> & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<ReturnType<typeof createProfileRenderHelpers>, "renderDetailItem"> &
    Pick<ReturnType<typeof createProfileStatusHandlers>, "formatDate">
) {
  const { formatDate, profile, renderDetailItem, t } = props;
  return (
    <>
      <div className="personal-details-section section-card">
        <h2 className="section-title">
          {t("jobSeekerProfile.personalInformation")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(t("jobSeekerProfile.firstName"), profile.firstName)}
          {renderDetailItem(t("jobSeekerProfile.lastName"), profile.lastName)}
          {renderDetailItem(t("jobSeekerProfile.email"), profile.email)}
          {renderDetailItem(
            t("jobSeekerProfile.billingEmail"),
            profile.billingEmail
          )}
          {renderDetailItem(t("jobSeekerProfile.mobile"), profile.mobile)}
          {renderDetailItem(
            t("jobSeekerProfile.dateOfBirth"),
            formatDate(profile.dob, false)
          )}
        </div>
      </div>
    </>
  );
}
