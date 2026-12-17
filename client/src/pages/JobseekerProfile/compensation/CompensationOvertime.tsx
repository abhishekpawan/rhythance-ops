import type { useCompensationState } from "./useCompensationState";
import type { createCompensationHelpers } from "./createCompensationHelpers";
import type { useCompensationOvertime } from "./useCompensationOvertime";

export function CompensationOvertime(
  props: Pick<
    ReturnType<typeof useCompensationState>,
    "register" | "t" | "allErrors"
  > &
    Pick<ReturnType<typeof createCompensationHelpers>, "shouldShowError"> &
    Pick<ReturnType<typeof useCompensationOvertime>, "showOvertimeFields">
) {
  const { allErrors, register, shouldShowError, showOvertimeFields, t } = props;
  return (
    <>
      <div className="form-section">
        <h3>{t("profileCreate.compensation.overtimeSettings")}</h3>

        <div className="container-form">
          <input
            id="overtimeEnabled"
            type="checkbox"
            className="toggle-form"
            {...register("overtimeEnabled")}
          />
          <label htmlFor="overtimeEnabled" className="label-form">
            {t("profileCreate.compensation.overtimeEnabled")}
          </label>
          {shouldShowError("overtimeEnabled") && (
            <p className="error-message">
              {allErrors.overtimeEnabled?.message}
            </p>
          )}
        </div>

        {showOvertimeFields && (
          <div className="overtime-fields">
            <div className="form-row">
              <div className="form-group">
                <label
                  htmlFor="overtimeHours"
                  className="form-label"
                  data-required="*"
                >
                  {t("profileCreate.compensation.overtimeHours")}
                </label>
                <input
                  id="overtimeHours"
                  type="text"
                  className="form-input"
                  placeholder={t(
                    "profileCreate.compensation.overtimeHoursPlaceholder"
                  )}
                  {...register("overtimeHours")}
                />
                {shouldShowError("overtimeHours") && (
                  <p className="error-message">
                    {allErrors.overtimeHours?.message}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label
                  htmlFor="overtimeBillRate"
                  className="form-label"
                  data-required="*"
                >
                  {t("profileCreate.compensation.overtimeBillRate")}
                </label>
                <input
                  id="overtimeBillRate"
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-input"
                  placeholder={t(
                    "profileCreate.compensation.overtimeBillRatePlaceholder"
                  )}
                  {...register("overtimeBillRate")}
                />
                {shouldShowError("overtimeBillRate") && (
                  <p className="error-message">
                    {allErrors.overtimeBillRate?.message}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label
                  htmlFor="overtimePayRate"
                  className="form-label"
                  data-required="*"
                >
                  {t("profileCreate.compensation.overtimePayRate")}
                </label>
                <input
                  id="overtimePayRate"
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-input"
                  placeholder={t(
                    "profileCreate.compensation.overtimePayRatePlaceholder"
                  )}
                  {...register("overtimePayRate")}
                />
                {shouldShowError("overtimePayRate") && (
                  <p className="error-message">
                    {allErrors.overtimePayRate?.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
