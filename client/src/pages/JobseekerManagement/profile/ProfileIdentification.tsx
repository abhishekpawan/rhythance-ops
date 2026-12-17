import type { useProfileState } from "./useProfileState";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";
import type { createProfileStatusHandlers } from "./createProfileStatusHandlers";

export function ProfileIdentification(
  props: Pick<ReturnType<typeof useProfileState>, "t"> & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<ReturnType<typeof createProfileRenderHelpers>, "renderDetailItem"> &
    Pick<ReturnType<typeof createProfileStatusHandlers>, "formatDate">
) {
  const { formatDate, profile, renderDetailItem, t } = props;
  return (
    <>
      <div className="identification-section section-card">
        <h2 className="section-title">
          {t("jobSeekerProfile.identification")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("jobSeekerProfile.licenseNumber"),
            profile.licenseNumber
          )}
          {renderDetailItem(
            t("jobSeekerProfile.passportNumber"),
            profile.passportNumber
          )}
          {renderDetailItem(t("jobSeekerProfile.sinNumber"), profile.sinNumber)}
          {renderDetailItem(
            t("jobSeekerProfile.sinExpiryLabel"),
            formatDate(profile.sinExpiry, false)
          )}
          {renderDetailItem(
            t("jobSeekerProfile.workPermitUci"),
            profile.workPermitUci
          )}
          {renderDetailItem(
            t("jobSeekerProfile.workPermitExpiry"),
            formatDate(profile.workPermitExpiry, false)
          )}
          {renderDetailItem(
            t("jobSeekerProfile.businessNumber"),
            profile.businessNumber
          )}
          {renderDetailItem(
            t("jobSeekerProfile.corporationName"),
            profile.corporationName
          )}
        </div>
      </div>
    </>
  );
}
