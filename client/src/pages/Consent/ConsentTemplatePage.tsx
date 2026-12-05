import { ArrowLeft, ArrowRight, FileText } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import PDFViewerModal from "../../components/PDFViewerModal";
import "../../styles/pages/CreateConsentPage.css";
import "../../styles/pages/ConsentTemplatePage.css";
import { useConsentTemplateState } from "./template/useConsentTemplateState";
import { useConsentTemplateData } from "./template/useConsentTemplateData";
import { useConsentTemplateEffects } from "./template/useConsentTemplateEffects";
import { createConsentTemplateMapper } from "./template/createConsentTemplateMapper";
import { createConsentTemplateDocumentHandlers } from "./template/createConsentTemplateDocumentHandlers";
import { createConsentTemplateSubmit } from "./template/createConsentTemplateSubmit";
import { ConsentTemplateInfo } from "./template/ConsentTemplateInfo";
import { ConsentTemplateDocument } from "./template/ConsentTemplateDocument";
import { ConsentTemplateFieldSetup } from "./template/ConsentTemplateFieldSetup";
import { ConsentTemplateMapper } from "./template/ConsentTemplateMapper";
import { ConsentTemplateExisting } from "./template/ConsentTemplateExisting";

export function ConsentTemplatePage() {
  const r_useConsentTemplateState = useConsentTemplateState();
  const r_useConsentTemplateData = useConsentTemplateData({
    ...r_useConsentTemplateState,
  });
  const r_useConsentTemplateEffects = useConsentTemplateEffects({
    ...r_useConsentTemplateState,
    ...r_useConsentTemplateData,
  });
  const r_createConsentTemplateMapper = createConsentTemplateMapper({
    ...r_useConsentTemplateState,
    ...r_useConsentTemplateData,
  });
  const r_createConsentTemplateDocumentHandlers =
    createConsentTemplateDocumentHandlers({
      ...r_useConsentTemplateState,
      ...r_useConsentTemplateData,
    });
  const r_createConsentTemplateSubmit = createConsentTemplateSubmit({
    ...r_useConsentTemplateState,
    ...r_useConsentTemplateData,
  });
  const view1 = {
    ...r_useConsentTemplateState,
    ...r_useConsentTemplateData,
    ...r_useConsentTemplateEffects,
    ...r_createConsentTemplateMapper,
    ...r_createConsentTemplateDocumentHandlers,
    ...r_createConsentTemplateSubmit,
  };
  const {
    deletingTemplateId,
    error,
    handleCreateTemplate,
    handleDeleteTemplate,
    isTemplateReady,
    loading,
    message,
    navigate,
    pdfUrl,
    selectedDocumentName,
    setShowPdfModal,
    setTemplateToDelete,
    showPdfModal,
    t,
    templateToDelete,
  } = view1;
  const view = view1;

  return (
    <div className="page-container">
      <AppHeader
        title={t("consent.templates.title")}
        actions={
          <button
            className="button secondary button-icon"
            onClick={() => navigate("/consent-dashboard")}
          >
            <ArrowLeft size={16} />
            <span>{t("buttons.back")}</span>
          </button>
        }
        statusMessage={message || error}
        statusType={error ? "error" : "success"}
      />

      <div className="content-container consent-management">
        {/* the top bar names the page: the badge and one line of text open it */}
        <div className="page-intro">
          <div className="user-role-badge">
            <FileText className="role-icon" />
            <span>{t("consent.templates.badge")}</span>
          </div>
          <p className="dashboard-subtitle">
            {t("consent.templates.description")}
          </p>
        </div>

        <div className="card create-consent-card">
          <div className="card-header">
            <div>
              <h2>{t("consent.templates.setupTitle")}</h2>
              <p>{t("consent.templates.setupDescription")}</p>
            </div>
            <button
              className="button primary button-icon"
              onClick={handleCreateTemplate}
              disabled={!isTemplateReady || loading}
            >
              <span>
                {loading
                  ? t("consent.templates.buttons.creatingTemplate")
                  : t("consent.templates.buttons.createTemplate")}
              </span>
              <ArrowRight size={16} />
            </button>
          </div>

          <div className="card-body">
            <div className="step2-layout-container">
              <div className="step2-left-section">
                <ConsentTemplateInfo {...view} />

                <ConsentTemplateDocument {...view} />

                <ConsentTemplateFieldSetup {...view} />
              </div>

              <div className="step2-right-section">
                <div className="form-section document-preview-section">
                  <label className="form-label">
                    <FileText size={16} />
                    <span>{t("consent.create.step2.templateSetupTitle")}</span>
                  </label>
                  <ConsentTemplateMapper {...view} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <ConsentTemplateExisting {...view} />
      </div>

      {showPdfModal && pdfUrl && (
        <PDFViewerModal
          pdfUrl={pdfUrl}
          documentName={
            selectedDocumentName || t("consent.create.defaultDocumentName")
          }
          isOpen={showPdfModal}
          onClose={() => setShowPdfModal(false)}
        />
      )}

      <ConfirmationModal
        isOpen={!!templateToDelete}
        title={t("consent.templates.deleteTemplateTitle")}
        message={t("consent.templates.deleteTemplateMessage", {
          template: templateToDelete?.templateName || "",
        })}
        confirmText={
          deletingTemplateId
            ? t("consent.templates.buttons.deletingTemplate")
            : t("consent.templates.deleteTemplate")
        }
        cancelText={t("buttons.cancel")}
        confirmButtonClass="danger"
        onConfirm={handleDeleteTemplate}
        onCancel={() => {
          if (!deletingTemplateId) {
            setTemplateToDelete(null);
          }
        }}
      />
    </div>
  );
}
