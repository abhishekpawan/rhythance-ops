import { AlertCircle } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import "../../styles/pages/ConsentPage.css";
import "../../styles/pages/OnboardingConsent.css";
import { useOnboardingConsentState } from "./onboarding/useOnboardingConsentState";
import { useOnboardingConsentRedirect } from "./onboarding/useOnboardingConsentRedirect";
import { useOnboardingConsentWindow } from "./onboarding/useOnboardingConsentWindow";
import { createOnboardingConsentPdf } from "./onboarding/createOnboardingConsentPdf";
import { useOnboardingConsentSignedUrl } from "./onboarding/useOnboardingConsentSignedUrl";
import { useOnboardingConsentLoad } from "./onboarding/useOnboardingConsentLoad";
import { createOnboardingConsentSubmit } from "./onboarding/createOnboardingConsentSubmit";
import { createOnboardingConsentFormat } from "./onboarding/createOnboardingConsentFormat";
import { createOnboardingConsentStatus } from "./onboarding/createOnboardingConsentStatus";
import { OnboardingConsentSkeleton } from "./onboarding/OnboardingConsentSkeleton";
import { OnboardingPdfPanel } from "./onboarding/OnboardingPdfPanel";
import { OnboardingDocumentInfo } from "./onboarding/OnboardingDocumentInfo";
import { OnboardingCompletion } from "./onboarding/OnboardingCompletion";
import { OnboardingForm } from "./onboarding/OnboardingForm";

export function OnboardingConsent() {
  const r_useOnboardingConsentState = useOnboardingConsentState();
  const r_useOnboardingConsentRedirect = useOnboardingConsentRedirect({
    ...r_useOnboardingConsentState,
  });
  const r_useOnboardingConsentWindow = useOnboardingConsentWindow({
    ...r_useOnboardingConsentState,
  });
  const r_createOnboardingConsentPdf = createOnboardingConsentPdf({
    ...r_useOnboardingConsentState,
  });
  const r_useOnboardingConsentSignedUrl = useOnboardingConsentSignedUrl();
  const r_useOnboardingConsentLoad = useOnboardingConsentLoad({
    ...r_useOnboardingConsentState,
    ...r_useOnboardingConsentSignedUrl,
  });
  const r_createOnboardingConsentSubmit = createOnboardingConsentSubmit({
    ...r_useOnboardingConsentState,
  });
  const r_createOnboardingConsentFormat = createOnboardingConsentFormat();
  const view1 = {
    ...r_useOnboardingConsentState,
    ...r_useOnboardingConsentRedirect,
    ...r_useOnboardingConsentWindow,
    ...r_createOnboardingConsentPdf,
    ...r_useOnboardingConsentSignedUrl,
    ...r_useOnboardingConsentLoad,
    ...r_createOnboardingConsentSubmit,
    ...r_createOnboardingConsentFormat,
  };
  const { consentData, error, isSubmitted, loading, t } = view1;

  if (loading) {
    return (
      <div className="obc-page">
        <AppHeader title={t("consent.employmentAgreement")} />
        <OnboardingConsentSkeleton />
      </div>
    );
  }

  if (error && !consentData) {
    return (
      <div className="obc-page">
        <AppHeader title={t("consent.employmentAgreement")} />
        <div className="ccp-error-container">
          <div className="ccp-error-content">
            <AlertCircle className="ccp-error-icon" size={48} />
            <h1 className="ccp-error-title">{t("consent.unableToLoad")}</h1>
            <p className="ccp-error-message">{error}</p>
            <button
              className="ccp-button ccp-button-secondary"
              onClick={() => window.location.reload()}
            >
              {t("buttons.tryAgain")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!consentData) return null;

  const r_createOnboardingConsentStatus = createOnboardingConsentStatus({
    ...r_useOnboardingConsentState,
    consentData,
  });
  const view = { ...view1, ...r_createOnboardingConsentStatus, consentData };
  const { isCompleted } = view;

  return (
    <div className="obc-page">
      <AppHeader title={t("consent.employmentAgreement")} />

      <div className="obc-notice">
        <AlertCircle size={18} />
        <span>{t("consent.mustSignToAccess")}</span>
      </div>

      <div className="ccp-main-layout">
        <OnboardingPdfPanel {...view} />

        {/* Content Panel */}
        <div className="ccp-content-panel">
          <OnboardingDocumentInfo {...view} />

          {/* Consent Form or Completion */}
          {isCompleted || isSubmitted ? (
            <OnboardingCompletion {...view} />
          ) : (
            <OnboardingForm {...view} />
          )}
        </div>
      </div>

      <footer className="ccp-footer">
        <p className="ccp-footer-text">
          {t("consent.poweredBy")} <strong>{t("app.name")}</strong> •{" "}
          {t("consent.secureDigitalConsent")}
        </p>
      </footer>
    </div>
  );
}
