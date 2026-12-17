import type { usePersonalInfoState } from "./usePersonalInfoState";
import type { createPersonalInfoHandlers } from "./createPersonalInfoHandlers";

export function PersonalInfoIdentification(
  props: Pick<
    ReturnType<typeof usePersonalInfoState>,
    "t" | "lightRules" | "register" | "allErrors" | "watchedSin"
  > &
    Pick<
      ReturnType<typeof createPersonalInfoHandlers>,
      | "validateSinNumber"
      | "debouncedValidateSin"
      | "shouldShowError"
      | "validateUciNumber"
      | "debouncedValidateUci"
    >
) {
  const {
    allErrors,
    debouncedValidateSin,
    debouncedValidateUci,
    lightRules,
    register,
    shouldShowError,
    t,
    validateSinNumber,
    validateUciNumber,
    watchedSin,
  } = props;
  return (
    <>
      <div className="form-section">
        <h3>{t("profileCreate.personalInfo.additionalInfoTitle")}</h3>
        <p className="section-description">
          {t("profileCreate.personalInfo.additionalInfoDescription")}
        </p>

        <div className="form-row">
          <div className="form-group">
            <label
              htmlFor="sinNumber"
              className="form-label"
              data-required={lightRules ? undefined : "*"}
            >
              {t("profileCreate.personalInfo.sinNumber")}
            </label>
            <input
              id="sinNumber"
              type="text"
              className="form-input"
              placeholder={t("profileCreate.personalInfo.sinNumberPlaceholder")}
              maxLength={9}
              pattern="\d*"
              inputMode="numeric"
              {...register("sinNumber", {
                validate: validateSinNumber,
                onChange: (e) => {
                  // Remove any non-digit characters as the user types
                  const value = e.target.value;
                  const digitsOnly = value.replace(/\D/g, "");
                  if (value !== digitsOnly) {
                    e.target.value = digitsOnly;
                  }
                  // Debounced validation on change for immediate feedback
                  debouncedValidateSin(digitsOnly);
                },
              })}
            />
            {shouldShowError("sinNumber") && (
              <p className="error-message">{allErrors.sinNumber?.message}</p>
            )}
            <p className="field-note">
              {t("profileCreate.personalInfo.sinNumberNote")}
            </p>
          </div>

          <div className="form-group">
            <label
              htmlFor="sinExpiry"
              className="form-label"
              data-required={
                watchedSin && watchedSin.startsWith("9") ? "*" : undefined
              }
            >
              {t("profileCreate.personalInfo.sinExpiry")}
            </label>
            <div className="date-picker-container">
              <input
                id="sinExpiry"
                type="date"
                className="form-input"
                disabled={!watchedSin || !watchedSin.startsWith("9")}
                {...register("sinExpiry")}
                onClick={(e) => {
                  if (watchedSin && watchedSin.startsWith("9")) {
                    e.currentTarget.showPicker();
                  }
                }}
              />
            </div>
            {shouldShowError("sinExpiry") && (
              <p className="error-message">{allErrors.sinExpiry?.message}</p>
            )}
            {watchedSin && !watchedSin.startsWith("9") && (
              <p className="field-note">
                SIN expiry is not required for Canadian citizens and permanent
                residents
              </p>
            )}
          </div>
        </div>
        {/* UCI fields - only show for temporary residents (SIN starting with '9') */}
        {watchedSin && watchedSin.startsWith("9") && (
          <div className="form-row">
            <div className="form-group">
              <label
                htmlFor="workPermitUci"
                className="form-label"
                data-required="*"
              >
                {t("profileCreate.personalInfo.workPermitUci")}
              </label>
              <input
                id="workPermitUci"
                type="text"
                className="form-input"
                placeholder={t(
                  "profileCreate.personalInfo.workPermitUciPlaceholder"
                )}
                maxLength={10}
                pattern="\d*"
                inputMode="numeric"
                {...register("workPermitUci", {
                  validate: validateUciNumber,
                  onChange: (e) => {
                    // Remove any non-digit characters as the user types
                    const value = e.target.value;
                    const digitsOnly = value.replace(/\D/g, "");
                    if (value !== digitsOnly) {
                      e.target.value = digitsOnly;
                    }
                    // Debounced validation on change for immediate feedback
                    debouncedValidateUci(digitsOnly);
                  },
                })}
              />
              {shouldShowError("workPermitUci") && (
                <p className="error-message">
                  {allErrors.workPermitUci?.message}
                </p>
              )}
              <p className="field-note">
                {t("profileCreate.personalInfo.workPermitUciNote")}
              </p>
            </div>

            <div className="form-group">
              <label
                htmlFor="workPermitExpiry"
                className="form-label"
                data-required="*"
              >
                {t("profileCreate.personalInfo.workPermitExpiry")}
              </label>
              <div className="date-picker-container">
                <input
                  id="workPermitExpiry"
                  type="date"
                  className="form-input"
                  {...register("workPermitExpiry")}
                  onClick={(e) => e.currentTarget.showPicker()}
                />
              </div>
              {shouldShowError("workPermitExpiry") && (
                <p className="error-message">
                  {allErrors.workPermitExpiry?.message}
                </p>
              )}
              <p className="field-note">
                {t("profileCreate.personalInfo.workPermitExpiryNote")}
              </p>
            </div>
          </div>
        )}

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="businessNumber" className="form-label">
              {t("profileCreate.personalInfo.businessNumber")}
            </label>
            <input
              id="businessNumber"
              type="text"
              className="form-input"
              placeholder={t(
                "profileCreate.personalInfo.businessNumberPlaceholder"
              )}
              {...register("businessNumber")}
            />
          </div>

          <div className="form-group">
            <label htmlFor="corporationName" className="form-label">
              {t("profileCreate.personalInfo.corporationName")}
            </label>
            <input
              id="corporationName"
              type="text"
              className="form-input"
              placeholder={t(
                "profileCreate.personalInfo.corporationNamePlaceholder"
              )}
              {...register("corporationName")}
            />
          </div>
        </div>
      </div>
    </>
  );
}
