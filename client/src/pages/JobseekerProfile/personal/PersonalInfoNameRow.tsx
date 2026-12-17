import { getMaxDobDate } from "../../../utils/validation";
import type { usePersonalInfoState } from "./usePersonalInfoState";
import type { createPersonalInfoHandlers } from "./createPersonalInfoHandlers";

export function PersonalInfoNameRow(
  props: Pick<
    ReturnType<typeof usePersonalInfoState>,
    "t" | "register" | "allErrors"
  > &
    Pick<
      ReturnType<typeof createPersonalInfoHandlers>,
      "shouldShowError" | "validateDobField"
    >
) {
  const { allErrors, register, shouldShowError, t, validateDobField } = props;
  return (
    <>
      <div className="form-row name-dob-row">
        <div className="form-group">
          <label htmlFor="firstName" className="form-label" data-required="*">
            {t("profileCreate.personalInfo.firstName")}
          </label>
          <input
            id="firstName"
            type="text"
            className="form-input"
            placeholder={t("profileCreate.personalInfo.firstNamePlaceholder")}
            {...register("firstName")}
          />
          {shouldShowError("firstName") && (
            <p className="error-message">{allErrors.firstName?.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="lastName" className="form-label" data-required="*">
            {t("profileCreate.personalInfo.lastName")}
          </label>
          <input
            id="lastName"
            type="text"
            className="form-input"
            placeholder={t("profileCreate.personalInfo.lastNamePlaceholder")}
            {...register("lastName")}
          />
          {shouldShowError("lastName") && (
            <p className="error-message">{allErrors.lastName?.message}</p>
          )}
        </div>

        <div className="form-group dob-group">
          <label htmlFor="dob" className="form-label" data-required="*">
            {t("profileCreate.personalInfo.dob")}
          </label>
          <div className="date-picker-container">
            <input
              id="dob"
              type="date"
              className="form-input"
              max={getMaxDobDate()}
              {...register("dob", {
                validate: validateDobField,
                onChange: (e) => {
                  // Trigger validation immediately after date change
                  if (e.target.value) {
                    setTimeout(() => validateDobField(e.target.value), 0);
                  }
                },
              })}
              onClick={(e) => e.currentTarget.showPicker()}
            />
          </div>
          {shouldShowError("dob") && (
            <p className="error-message">{allErrors.dob?.message}</p>
          )}
          <p className="field-note">
            {t("profileCreate.personalInfo.dobNote")}
          </p>
        </div>
      </div>
    </>
  );
}
