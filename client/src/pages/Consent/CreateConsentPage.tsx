import { ArrowLeft, FileText, ArrowRight, Upload } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import PDFViewerModal from "../../components/PDFViewerModal";
import "../../styles/pages/CreateConsentPage.css";
import { useConsentCreateState } from "./create/useConsentCreateState";
import { useConsentCreateResetEffects } from "./create/useConsentCreateResetEffects";
import { useConsentDocumentsData } from "./create/useConsentDocumentsData";
import { useConsentRecipientsFetch } from "./create/useConsentRecipientsFetch";
import { useConsentCreateEffects } from "./create/useConsentCreateEffects";
import { createConsentFileHandlers } from "./create/createConsentFileHandlers";
import { createConsentRecipientHandlers } from "./create/createConsentRecipientHandlers";
import { createConsentStepHandlers } from "./create/createConsentStepHandlers";
import { ConsentProgressIndicator } from "./create/ConsentProgressIndicator";
import { ConsentStep1 } from "./create/ConsentStep1";
import { ConsentModeSelection } from "./create/ConsentModeSelection";
import { ConsentDocumentChooser } from "./create/ConsentDocumentChooser";
import { ConsentDocumentPreview } from "./create/ConsentDocumentPreview";
import { ConsentStep3 } from "./create/ConsentStep3";
import { ConsentRecipientModal } from "./create/ConsentRecipientModal";

export function CreateConsentPage() {
  const r_useConsentCreateState = useConsentCreateState();
  const r_useConsentCreateResetEffects = useConsentCreateResetEffects({
    ...r_useConsentCreateState,
  });
  const r_useConsentDocumentsData = useConsentDocumentsData({
    ...r_useConsentCreateState,
  });
  const r_useConsentRecipientsFetch = useConsentRecipientsFetch({
    ...r_useConsentCreateState,
  });
  const r_useConsentCreateEffects = useConsentCreateEffects({
    ...r_useConsentCreateState,
    ...r_useConsentDocumentsData,
    ...r_useConsentRecipientsFetch,
  });
  const r_createConsentFileHandlers = createConsentFileHandlers({
    ...r_useConsentCreateState,
  });
  const r_createConsentRecipientHandlers = createConsentRecipientHandlers({
    ...r_useConsentCreateState,
  });
  const r_createConsentStepHandlers = createConsentStepHandlers({
    ...r_useConsentCreateState,
    ...r_useConsentDocumentsData,
  });
  const view1 = {
    ...r_useConsentCreateState,
    ...r_useConsentCreateResetEffects,
    ...r_useConsentDocumentsData,
    ...r_useConsentRecipientsFetch,
    ...r_useConsentCreateEffects,
    ...r_createConsentFileHandlers,
    ...r_createConsentRecipientHandlers,
    ...r_createConsentStepHandlers,
  };
  const {
    consentMode,
    currentStep,
    error,
    handleBack,
    handleStep2Next,
    isStep2Ready,
    message,
    previewDocumentName,
    previewUrl,
    setShowPdfModal,
    showPdfModal,
    t,
  } = view1;
  const view = view1;

  return (
    <div className="page-container">
      <AppHeader
        title={t("consent.create.title")}
        actions={
          currentStep > 1 ? (
            <button
              className="button secondary button-icon"
              onClick={handleBack}
            >
              <ArrowLeft size={16} />
              <span>{t("buttons.back")}</span>
            </button>
          ) : null
        }
        statusMessage={message || error}
        statusType={error ? "error" : "success"}
      />

      <div className="content-container consent-management">
        {/* the top bar names the page: the badge and one line of text open it */}
        <div className="page-intro">
          <div className="user-role-badge">
            <FileText className="role-icon" />
            <span>{t("consent.create.uploadDocumentSelectRecipients")}</span>
          </div>
          <p className="dashboard-subtitle">
            {t("consent.create.description")}
          </p>
        </div>
        <div className="consent-creation-container">
          <ConsentProgressIndicator {...view} />

          <ConsentStep1 {...view} />

          {/* Step 2: Upload/Select Document */}
          {currentStep === 2 && (
            <div className="step-container animate-slide-in">
              <div className="card create-consent-card">
                <div className="card-header">
                  <div>
                    <h2>{t("consent.create.step2.title")}</h2>
                    <p>{t("consent.create.step2.description")}</p>
                  </div>
                  <button
                    className="button primary button-icon"
                    onClick={handleStep2Next}
                    disabled={!isStep2Ready}
                  >
                    <span>{t("consent.create.step2.next")}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
                <div className="card-body">
                  <div className="step2-layout-container">
                    {/* Left Side - Document Selection */}
                    <div className="step2-left-section">
                      <div className="form-section document-form-section">
                        <label className="form-label">
                          <Upload size={16} />
                          <span>
                            {consentMode === "autofill"
                              ? t("consent.create.step2.selectTemplateLabel")
                              : t("consent.create.step2.uploadDocument")}
                          </span>
                        </label>

                        <ConsentModeSelection {...view} />

                        <ConsentDocumentChooser {...view} />
                      </div>
                    </div>

                    <ConsentDocumentPreview {...view} />
                  </div>

                  {error && <div className="error-message">{error}</div>}

                  <div className="form-actions">
                    <button
                      className="button primary button-icon"
                      onClick={handleStep2Next}
                      disabled={!isStep2Ready}
                    >
                      <span>{t("consent.create.step2.next")}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <ConsentStep3 {...view} />

          <ConsentRecipientModal {...view} />

          {/* PDF Viewer Modal */}
          {showPdfModal && previewUrl && (
            <PDFViewerModal
              pdfUrl={previewUrl}
              documentName={previewDocumentName}
              isOpen={showPdfModal}
              onClose={() => setShowPdfModal(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
