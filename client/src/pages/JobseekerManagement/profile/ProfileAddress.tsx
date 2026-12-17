import type { useProfileState } from "./useProfileState";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";

export function ProfileAddress(
  props: Pick<ReturnType<typeof useProfileState>, "t"> & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<ReturnType<typeof createProfileRenderHelpers>, "renderDetailItem">
) {
  const { profile, renderDetailItem, t } = props;
  return (
    <>
      <div className="address-section section-card">
        <h2 className="section-title">{t("jobSeekerProfile.address")}</h2>
        <div className="detail-group">
          {renderDetailItem(t("jobSeekerProfile.street"), profile.street)}
          {renderDetailItem(t("jobSeekerProfile.city"), profile.city)}
          {renderDetailItem(t("jobSeekerProfile.province"), profile.province)}
          {renderDetailItem(
            t("jobSeekerProfile.postalCode"),
            profile.postalCode
          )}
        </div>
      </div>
    </>
  );
}
