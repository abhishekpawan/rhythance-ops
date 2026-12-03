import { User, AlertCircle, CheckCircle } from "lucide-react";
import type { useConsentSigningState } from "./useConsentSigningState";
import type { createConsentSigningSubmit } from "./createConsentSigningSubmit";

export function ConsentForm(
  props: Pick<
    ReturnType<typeof useConsentSigningState>,
    | "t"
    | "consentedName"
    | "setConsentedName"
    | "submitting"
    | "submitError"
    | "isSubmitted"
  > &
    Pick<ReturnType<typeof createConsentSigningSubmit>, "handleSubmitConsent">
) {
  const {
    consentedName,
    handleSubmitConsent,
    isSubmitted,
    setConsentedName,
    submitError,
    submitting,
    t,
  } = props;
  return (
    <>
      <div className="ccp-form-section">
        <div className="ccp-form-header">
          <h3 className="ccp-form-title">{t("consent.provideConsent")}</h3>
          <p className="ccp-form-description">
            {t("consent.provideConsentDesc")}
          </p>
        </div>

        <form onSubmit={handleSubmitConsent} className="ccp-consent-form">
          <div className="ccp-form-group">
            <label htmlFor="consentedName" className="ccp-form-label">
              <User className="ccp-label-icon" size={16} />
              {t("forms.fullName")} *
            </label>
            <input
              type="text"
              id="consentedName"
              value={consentedName}
              onChange={(e) => setConsentedName(e.target.value)}
              className="ccp-form-input"
              placeholder={t("forms.fullNamePlaceholder")}
              required
              disabled={submitting}
              autoComplete="name"
            />
          </div>

          <div className="ccp-form-group">
            <label className="ccp-checkbox-label">
              <input
                type="checkbox"
                required
                disabled={submitting}
                className="ccp-form-checkbox"
              />
              <span className="ccp-checkbox-text">
                {t("consent.confirmationText")}
              </span>
            </label>
          </div>

          {submitError && (
            <div className="ccp-error-message">
              <AlertCircle size={16} />
              <span>{submitError}</span>
            </div>
          )}

          {isSubmitted && (
            <div className="ccp-success-message">
              <CheckCircle size={16} />
              <span>{t("consent.submitSuccess")}</span>
            </div>
          )}

          <div className="ccp-form-actions">
            <button
              type="submit"
              className="ccp-button ccp-button-primary"
              disabled={submitting || !consentedName.trim()}
            >
              {submitting
                ? t("buttons.submitting")
                : t("consent.provideConsentButton")}
            </button>
          </div>
        </form>

        <div className="ccp-security-note">
          <p className="ccp-security-text">
            <strong>{t("consent.securityNote")}:</strong>{" "}
            {t("consent.securityNoteDesc")}
          </p>
        </div>
      </div>
    </>
  );
}
