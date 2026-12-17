import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import { PAYMENT_METHODS } from "../../../constants/formOptions";
import type { useCompensationState } from "./useCompensationState";
import type { createCompensationHelpers } from "./createCompensationHelpers";

export function CompensationPayment(
  props: Pick<
    ReturnType<typeof useCompensationState>,
    | "lightRules"
    | "isJobSeeker"
    | "t"
    | "register"
    | "allErrors"
    | "showSinHoursCap"
    | "showCashDeduction"
  > &
    Pick<ReturnType<typeof createCompensationHelpers>, "shouldShowError">
) {
  const {
    allErrors,
    isJobSeeker,
    lightRules,
    register,
    shouldShowError,
    showCashDeduction,
    showSinHoursCap,
    t,
  } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label
            htmlFor="paymentMethod"
            className="form-label"
            data-required={lightRules || isJobSeeker ? "" : "*"}
          >
            {t("profileCreate.compensation.paymentMethod")}
          </label>
          <select
            id="paymentMethod"
            className="form-input"
            {...register("paymentMethod")}
          >
            <option value="">
              {t("profileCreate.compensation.paymentMethodPlaceholder")}
            </option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {jobseekerOptionLabel("paymentMethod", method, t)}
              </option>
            ))}
          </select>
          {shouldShowError("paymentMethod") && (
            <p className="error-message">{allErrors.paymentMethod?.message}</p>
          )}
        </div>

        {showSinHoursCap && (
          <div className="form-group">
            <label
              htmlFor="sinPayrollHoursCap"
              className="form-label"
              data-required="*"
            >
              {t("profileCreate.compensation.sinPayrollHoursCap")}
            </label>
            <input
              id="sinPayrollHoursCap"
              type="number"
              min="0.01"
              step="0.01"
              className="form-input"
              placeholder={t(
                "profileCreate.compensation.sinPayrollHoursCapPlaceholder"
              )}
              {...register("sinPayrollHoursCap")}
            />
            {shouldShowError("sinPayrollHoursCap") && (
              <p className="error-message">
                {allErrors.sinPayrollHoursCap?.message}
              </p>
            )}
          </div>
        )}

        {showCashDeduction && (
          <div className="form-group">
            <label htmlFor="cashDeduction" className="form-label">
              {t("profileCreate.compensation.cashDeduction")}
            </label>
            <select
              id="cashDeduction"
              className="form-input"
              {...register("cashDeduction")}
            >
              <option value="0">0%</option>
              <option value="1">1%</option>
              <option value="2">2%</option>
              <option value="3">3%</option>
              <option value="4">4%</option>
              <option value="5">5%</option>
            </select>
            {shouldShowError("cashDeduction") && (
              <p className="error-message">
                {allErrors.cashDeduction?.message}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
