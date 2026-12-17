import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import {
  LICENSE_TYPES,
  EXPERIENCE_LEVELS,
} from "../../../constants/formOptions";
import type { useAddressQualState } from "./useAddressQualState";
import type { createAddressQualHelpers } from "./createAddressQualHelpers";

export function QualificationsStep(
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
        <h2>{t("profileCreate.qualifications.sectionTitle")}</h2>
        <p className="form-description">
          {t(
            lightRules
              ? "lightRules.qualifications.sectionDescription"
              : "profileCreate.qualifications.sectionDescription"
          )}
        </p>

        <div className="form-group">
          <label
            htmlFor="workPreference"
            className="form-label"
            data-required={lightRules ? undefined : "*"}
          >
            {t("profileCreate.qualifications.workPreference")}
          </label>
          <input
            id="workPreference"
            type="text"
            className="form-input"
            placeholder={t(
              lightRules
                ? "lightRules.qualifications.workPreferencePlaceholder"
                : "profileCreate.qualifications.workPreferencePlaceholder"
            )}
            {...register("workPreference")}
          />
          {shouldShowError("workPreference") && (
            <p className="error-message">{allErrors.workPreference?.message}</p>
          )}
        </div>

        <div className="form-group">
          <label
            htmlFor="bio"
            className="form-label"
            data-required={lightRules ? undefined : "*"}
          >
            {t("profileCreate.qualifications.bio")}
          </label>
          <textarea
            id="bio"
            className="form-input"
            placeholder={t(
              lightRules
                ? "lightRules.qualifications.bioPlaceholder"
                : "profileCreate.qualifications.bioPlaceholder"
            )}
            minLength={lightRules ? undefined : 100}
            {...register("bio")}
          />
          {shouldShowError("bio") && (
            <p className="error-message">{allErrors.bio?.message}</p>
          )}
          <p className="character-count">
            <small>
              {t(
                lightRules
                  ? "lightRules.qualifications.bioNote"
                  : "profileCreate.qualifications.bioNote"
              )}
            </small>
          </p>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label
              htmlFor="licenseType"
              className="form-label"
              data-required={lightRules ? undefined : "*"}
            >
              {t("profileCreate.qualifications.licenseType")}
            </label>
            <select
              id="licenseType"
              className="form-input"
              {...register("licenseType")}
            >
              <option value="">
                {t("profileCreate.qualifications.licenseTypePlaceholder")}
              </option>
              {LICENSE_TYPES.map((license) => (
                <option key={license} value={license}>
                  {jobseekerOptionLabel("licenseType", license, t)}
                </option>
              ))}
            </select>
            {shouldShowError("licenseType") && (
              <p className="error-message">{allErrors.licenseType?.message}</p>
            )}
          </div>

          <div className="form-group">
            <label
              htmlFor="experience"
              className="form-label"
              data-required={lightRules ? undefined : "*"}
            >
              {t("profileCreate.qualifications.experience")}
            </label>
            <select
              id="experience"
              className="form-input"
              {...register("experience")}
            >
              <option value="">
                {t("profileCreate.qualifications.experiencePlaceholder")}
              </option>
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {jobseekerOptionLabel("experience", level, t)}
                </option>
              ))}
            </select>
            {shouldShowError("experience") && (
              <p className="error-message">{allErrors.experience?.message}</p>
            )}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="manualDriving" className="form-label">
              {t("profileCreate.qualifications.manualDriving")}
            </label>
            <select
              id="manualDriving"
              className="form-input"
              {...register("manualDriving")}
            >
              <option value="NA">
                {jobseekerOptionLabel("manualDriving", "NA", t)}
              </option>
              <option value="Yes">{t("common.yes")}</option>
              <option value="No">{t("common.no")}</option>
            </select>
            {shouldShowError("manualDriving") && (
              <p className="error-message">
                {allErrors.manualDriving?.message}
              </p>
            )}
          </div>

          <div className="form-group">
            <label
              htmlFor="availability"
              className="form-label"
              data-required={lightRules ? undefined : "*"}
            >
              {t("profileCreate.qualifications.availability")}
            </label>
            <select
              id="availability"
              className="form-input"
              {...register("availability")}
            >
              <option value="Full-Time">
                {jobseekerOptionLabel("availability", "Full-Time", t)}
              </option>
              <option value="Part-Time">
                {jobseekerOptionLabel("availability", "Part-Time", t)}
              </option>
            </select>
            {shouldShowError("availability") && (
              <p className="error-message">{allErrors.availability?.message}</p>
            )}
          </div>
        </div>

        <div className="form-group checkbox-container">
          <input
            id="weekendAvailability"
            type="checkbox"
            className="form-checkbox"
            {...register("weekendAvailability")}
          />
          <label htmlFor="weekendAvailability" className="checkbox-label">
            {t("profileCreate.qualifications.weekendAvailability")}
          </label>
          {shouldShowError("weekendAvailability") && (
            <p className="error-message">
              {allErrors.weekendAvailability?.message}
            </p>
          )}
        </div>
      </>
    </>
  );
}
