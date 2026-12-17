import type { useProfileCreateForm } from "./useProfileCreateForm";
import type { useProfileCreateBase } from "./useProfileCreateBase";

export function ProfileCreateRequirementBanner(
  props: Pick<
    ReturnType<typeof useProfileCreateForm>,
    "recruiterEditRequiresGovernmentId"
  > &
    Pick<ReturnType<typeof useProfileCreateBase>, "t" | "lightRules">
) {
  const { lightRules, recruiterEditRequiresGovernmentId, t } = props;
  return (
    <>
      {recruiterEditRequiresGovernmentId && (
        <div className="profile-edit-requirement-banner">
          <p className="profile-edit-requirement-title">
            {t(
              lightRules
                ? "lightRules.missingGovernmentIdBannerTitle"
                : "profileCreate.missingGovernmentIdBannerTitle"
            )}
          </p>
          <p className="profile-edit-requirement-copy">
            {t(
              lightRules
                ? "lightRules.missingGovernmentIdBannerBody"
                : "profileCreate.missingGovernmentIdBannerBody"
            )}
          </p>
        </div>
      )}
    </>
  );
}
