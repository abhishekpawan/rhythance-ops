import type { useAddressQualState } from "./useAddressQualState";
import type { createAddressQualHelpers } from "./createAddressQualHelpers";

export function AddressStep(
  props: Pick<
    ReturnType<typeof useAddressQualState>,
    "t" | "lightRules" | "register" | "allErrors"
  > &
    Pick<ReturnType<typeof createAddressQualHelpers>, "shouldShowError">
) {
  const { allErrors, lightRules, register, shouldShowError, t } = props;
  return (
    <>
      <>
        <h2>{t("profileCreate.address.sectionTitle")}</h2>
        <p className="form-description">
          {t(
            lightRules
              ? "lightRules.address.sectionDescription"
              : "profileCreate.address.sectionDescription"
          )}
        </p>

        <div className="form-group">
          <label
            htmlFor="street"
            className="form-label"
            data-required={lightRules ? undefined : "*"}
          >
            {t("profileCreate.address.street")}
          </label>
          <textarea
            id="street"
            className="form-input"
            placeholder={t("profileCreate.address.streetPlaceholder")}
            {...register("street")}
          />
          {shouldShowError("street") && (
            <p className="error-message">{allErrors.street?.message}</p>
          )}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label
              htmlFor="city"
              className="form-label"
              data-required={lightRules ? undefined : "*"}
            >
              {t("profileCreate.address.city")}
            </label>
            <input
              id="city"
              type="text"
              className="form-input"
              placeholder={t("profileCreate.address.cityPlaceholder")}
              {...register("city")}
            />
            {shouldShowError("city") && (
              <p className="error-message">{allErrors.city?.message}</p>
            )}
          </div>

          <div className="form-group">
            <label
              htmlFor="province"
              className="form-label"
              data-required={lightRules ? undefined : "*"}
            >
              {t("profileCreate.address.province")}
            </label>
            <input
              id="province"
              type="text"
              className="form-input"
              placeholder={t("profileCreate.address.provincePlaceholder")}
              {...register("province")}
            />
            {shouldShowError("province") && (
              <p className="error-message">{allErrors.province?.message}</p>
            )}
          </div>
        </div>

        <div className="form-group">
          <label
            htmlFor="postalCode"
            className="form-label"
            data-required={lightRules ? undefined : "*"}
          >
            {t("profileCreate.address.postalCode")}
          </label>
          <input
            id="postalCode"
            type="text"
            className="form-input"
            placeholder={t("profileCreate.address.postalCodePlaceholder")}
            {...register("postalCode")}
          />
          {shouldShowError("postalCode") && (
            <p className="error-message">{allErrors.postalCode?.message}</p>
          )}
        </div>
      </>
    </>
  );
}
