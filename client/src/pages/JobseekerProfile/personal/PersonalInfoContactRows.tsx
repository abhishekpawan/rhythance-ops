import { Eye, Pencil } from "lucide-react";
import type { usePersonalInfoState } from "./usePersonalInfoState";
import type { createPersonalInfoHandlers } from "./createPersonalInfoHandlers";

export function PersonalInfoContactRows(
  props: Pick<
    ReturnType<typeof usePersonalInfoState>,
    | "t"
    | "register"
    | "disableEmail"
    | "emailAvailabilityMessage"
    | "emailAvailable"
    | "isCheckingEmail"
    | "existingProfileId"
    | "existingDraftId"
    | "allErrors"
    | "disableMobile"
  > &
    Pick<
      ReturnType<typeof createPersonalInfoHandlers>,
      "handleViewProfile" | "handleEditDraft" | "shouldShowError"
    >
) {
  const {
    allErrors,
    disableEmail,
    disableMobile,
    emailAvailabilityMessage,
    emailAvailable,
    existingDraftId,
    existingProfileId,
    handleEditDraft,
    handleViewProfile,
    isCheckingEmail,
    register,
    shouldShowError,
    t,
  } = props;
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="email" className="form-label" data-required="*">
            {t("profileCreate.personalInfo.email")}
          </label>
          <input
            id="email"
            type="email"
            className="form-input"
            placeholder={t("profileCreate.personalInfo.emailPlaceholder")}
            {...register("email")}
            disabled={disableEmail}
            readOnly={disableEmail}
          />
          {disableEmail && (
            <p className="field-note">
              {t("profileCreate.personalInfo.emailNote")}
            </p>
          )}
          {!disableEmail && emailAvailabilityMessage && (
            <div className="email-validation-container">
              <p
                className={`availability-message ${
                  emailAvailable ? "success" : "error"
                }`}
              >
                {isCheckingEmail
                  ? t("profileCreate.personalInfo.checking")
                  : emailAvailabilityMessage}
              </p>

              {/* Show View Profile button if email exists in a profile */}
              {existingProfileId && !isCheckingEmail && (
                <button
                  type="button"
                  className="button secondary sm"
                  onClick={handleViewProfile}
                >
                  <Eye size={14} />{" "}
                  {t("profileCreate.personalInfo.viewProfile")}
                </button>
              )}

              {/* Show Edit Draft button if email exists in a draft */}
              {existingDraftId && !isCheckingEmail && (
                <button
                  type="button"
                  className="button secondary sm"
                  onClick={handleEditDraft}
                >
                  <Pencil size={14} />{" "}
                  {t("profileCreate.personalInfo.editDraft")}
                </button>
              )}
            </div>
          )}
          {shouldShowError("email") && !disableEmail && (
            <p className="error-message">{allErrors.email?.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="billingEmail" className="form-label">
            {t("profileCreate.personalInfo.billingEmail")}
          </label>
          <input
            id="billingEmail"
            type="email"
            className="form-input"
            placeholder={t(
              "profileCreate.personalInfo.billingEmailPlaceholder"
            )}
            {...register("billingEmail")}
          />
          {shouldShowError("billingEmail") && (
            <p className="error-message">{allErrors.billingEmail?.message}</p>
          )}
          <p className="field-note">
            {t("profileCreate.personalInfo.billingEmailNote")}
          </p>
        </div>
        <div className="form-group">
          <label htmlFor="mobile" className="form-label" data-required="*">
            {t("profileCreate.personalInfo.mobile")}
          </label>
          <input
            id="mobile"
            type="tel"
            className="form-input"
            placeholder={t("profileCreate.personalInfo.mobilePlaceholder")}
            {...register("mobile")}
            disabled={disableMobile}
            readOnly={disableMobile}
          />
          {disableMobile && (
            <p className="field-note">
              {t("profileCreate.personalInfo.mobileNote")}
            </p>
          )}
          {shouldShowError("mobile") && (
            <p className="error-message">{allErrors.mobile?.message}</p>
          )}
        </div>
      </div>
    </>
  );
}
