import { AlertCircle } from "lucide-react";
import "../../styles/pages/ConsentPage.css";
import { useConsentSigningState } from "./signing/useConsentSigningState";
import { useConsentSigningWindow } from "./signing/useConsentSigningWindow";
import { createConsentSigningPdf } from "./signing/createConsentSigningPdf";
import { useConsentSigningSignedUrl } from "./signing/useConsentSigningSignedUrl";
import { useConsentSigningLoad } from "./signing/useConsentSigningLoad";
import { createConsentSigningSubmit } from "./signing/createConsentSigningSubmit";
import { createConsentSigningFormat } from "./signing/createConsentSigningFormat";
import { createConsentSigningStatus } from "./signing/createConsentSigningStatus";
import { ConsentLoadingSkeleton } from "./signing/ConsentLoadingSkeleton";
import { ConsentSigningHeader } from "./signing/ConsentSigningHeader";
import { ConsentPdfPanel } from "./signing/ConsentPdfPanel";
import { ConsentDocumentInfo } from "./signing/ConsentDocumentInfo";
import { ConsentCompletion } from "./signing/ConsentCompletion";
import { ConsentExpired } from "./signing/ConsentExpired";
import { ConsentForm } from "./signing/ConsentForm";

export function ConsentPage() {
  const r_useConsentSigningState = useConsentSigningState();
  const r_useConsentSigningWindow = useConsentSigningWindow({
    ...r_useConsentSigningState,
  });
  const r_createConsentSigningPdf = createConsentSigningPdf({
    ...r_useConsentSigningState,
  });
  const r_useConsentSigningSignedUrl = useConsentSigningSignedUrl();
  const r_useConsentSigningLoad = useConsentSigningLoad({
    ...r_useConsentSigningState,
    ...r_useConsentSigningSignedUrl,
  });
  const r_createConsentSigningSubmit = createConsentSigningSubmit({
    ...r_useConsentSigningState,
  });
  const r_createConsentSigningFormat = createConsentSigningFormat();
  const view1 = {
    ...r_useConsentSigningState,
    ...r_useConsentSigningWindow,
    ...r_createConsentSigningPdf,
    ...r_useConsentSigningSignedUrl,
    ...r_useConsentSigningLoad,
    ...r_createConsentSigningSubmit,
    ...r_createConsentSigningFormat,
  };
  const { consentData, error, loading, t } = view1;

  if (loading) {
    return <ConsentLoadingSkeleton />;
  }

  if (error) {
    return (
      <div className="ccp-page">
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

  if (!consentData) {
    return (
      <div className="ccp-page">
        <div className="ccp-error-container">
          <div className="ccp-error-content">
            <AlertCircle className="ccp-error-icon" size={48} />
            <h1 className="ccp-error-title">{t("consent.documentNotFound")}</h1>
            <p className="ccp-error-message">
              {t("consent.documentNotFoundDesc")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const r_createConsentSigningStatus = createConsentSigningStatus({
    ...r_useConsentSigningState,
    consentData,
  });
  const view = { ...view1, ...r_createConsentSigningStatus, consentData };
  const { isCompleted, isExpired } = view;

  return (
    <div className="ccp-page">
      <ConsentSigningHeader {...view} />

      {/* Main Layout */}
      <div className="ccp-main-layout">
        <ConsentPdfPanel {...view} />

        {/* Content Panel */}
        <div className="ccp-content-panel">
          <ConsentDocumentInfo {...view} />

          {/* Main Content Based on Status */}
          {isCompleted ? (
            /* Completion View */
            <ConsentCompletion {...view} />
          ) : isExpired ? (
            /* Expired View */
            <ConsentExpired {...view} />
          ) : (
            /* Consent Form */
            <ConsentForm {...view} />
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="ccp-footer">
        <p className="ccp-footer-text">
          {t("consent.poweredBy")} <strong>{t("app.name")}</strong> •{" "}
          {t("consent.secureDigitalConsent")}
        </p>
      </footer>
    </div>
  );
}
