import type { usePersonalInfoState } from "./usePersonalInfoState";
import type { createPersonalInfoHandlers } from "./createPersonalInfoHandlers";

export function PersonalInfoLicenseRow(
  props: Pick<
    ReturnType<typeof usePersonalInfoState>,
    "lightRules" | "t" | "register" | "allErrors"
  > &
    Pick<ReturnType<typeof createPersonalInfoHandlers>, "shouldShowError">
) {
  const { allErrors, lightRules, register, shouldShowError, t } = props;
  return (
    <>
      <div className="form-row license-row">
        {!lightRules && (
          <div className="form-info" data-required="*">
            <small>{t("profileCreate.personalInfo.atLeastOneId")}</small>
          </div>
        )}
        <div className="form-row">
          <div className="form-group">
            <label
              htmlFor="licenseNumber"
              className="form-label"
              data-required={lightRules ? "*" : undefined}
            >
              {t("profileCreate.personalInfo.licenseNumber")}
            </label>
            <input
              id="licenseNumber"
              type="text"
              className="form-input"
              placeholder={t(
                "profileCreate.personalInfo.licenseNumberPlaceholder"
              )}
              {...register("licenseNumber")}
            />
            {shouldShowError("licenseNumber") && (
              <p className="error-message">
                {allErrors.licenseNumber?.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="passportNumber" className="form-label">
              {t("profileCreate.personalInfo.passportNumber")}
            </label>
            <input
              id="passportNumber"
              type="text"
              className="form-input"
              placeholder={t(
                "profileCreate.personalInfo.passportNumberPlaceholder"
              )}
              {...register("passportNumber")}
            />
            {shouldShowError("passportNumber") && (
              <p className="error-message">
                {allErrors.passportNumber?.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
