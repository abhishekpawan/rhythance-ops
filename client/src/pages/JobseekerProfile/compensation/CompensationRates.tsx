import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import { PAYRATE_TYPES } from "../../../constants/formOptions";
import type { useCompensationState } from "./useCompensationState";
import type { createCompensationHelpers } from "./createCompensationHelpers";

export function CompensationRates(
  props: Pick<
    ReturnType<typeof useCompensationState>,
    | "lightRules"
    | "isJobSeeker"
    | "t"
    | "register"
    | "allErrors"
    | "hidePayRate"
  > &
    Pick<ReturnType<typeof createCompensationHelpers>, "shouldShowError">
) {
  const {
    allErrors,
    hidePayRate,
    isJobSeeker,
    lightRules,
    register,
    shouldShowError,
    t,
  } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label
            htmlFor="payrateType"
            className="form-label"
            data-required={lightRules || isJobSeeker ? "" : "*"}
          >
            {t("profileCreate.compensation.payrateType")}
          </label>
          <select
            id="payrateType"
            className="form-input"
            {...register("payrateType")}
          >
            {PAYRATE_TYPES.slice(0, 3).map((type) => (
              <option key={type} value={type}>
                {jobseekerOptionLabel("payrateType", type, t)}
              </option>
            ))}
          </select>
          {shouldShowError("payrateType") && (
            <p className="error-message">{allErrors.payrateType?.message}</p>
          )}
        </div>

        {hidePayRate ? (
          <>
            {/* Hidden payRate and billRate inputs (both default to 0) */}
            <input type="hidden" {...register("billRate")} value="0" />
            <input type="hidden" {...register("payRate")} value="0" />
          </>
        ) : (
          <div className="form-group">
            <input type="hidden" {...register("billRate")} value="0" />
            <label
              htmlFor="payRate"
              className="form-label"
              data-required={lightRules || isJobSeeker ? "" : "*"}
            >
              {t("profileCreate.compensation.payRate")}
            </label>
            <input
              id="payRate"
              type="number"
              min="0"
              step="0.01"
              className="form-input"
              placeholder={t("profileCreate.compensation.payRatePlaceholder")}
              {...register("payRate")}
            />
            {shouldShowError("payRate") && (
              <p className="error-message">{allErrors.payRate?.message}</p>
            )}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="hstGst" className="form-label">
            {t("profileCreate.compensation.hstGst")}
          </label>
          <select id="hstGst" className="form-input" {...register("hstGst")}>
            <option value="">
              {jobseekerOptionLabel("hstGst", "None", t)}
            </option>
            <option value="5">5%</option>
            <option value="13">13%</option>
            <option value="15">15%</option>
          </select>
          {shouldShowError("hstGst") && (
            <p className="error-message">{allErrors.hstGst?.message}</p>
          )}
        </div>
      </div>
    </>
  );
}
