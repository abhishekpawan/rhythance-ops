import { FileText } from "lucide-react";
import PDFThumbnail from "../../../components/PDFThumbnail";
import type { useConsentCreateState } from "./useConsentCreateState";
import type { createConsentStepHandlers } from "./createConsentStepHandlers";
import type { useConsentDocumentsData } from "./useConsentDocumentsData";

export function ConsentDocumentPreview(
  props: Pick<
    ReturnType<typeof useConsentCreateState>,
    "consentMode" | "t" | "setShowPdfModal"
  > &
    Pick<ReturnType<typeof createConsentStepHandlers>, "previewUrl"> &
    Pick<ReturnType<typeof useConsentDocumentsData>, "selectedTemplate">
) {
  const { consentMode, previewUrl, selectedTemplate, setShowPdfModal, t } =
    props;
  return (
    <>
      {/* Right Side - PDF Preview */}
      <div className="step2-right-section">
        <div className="form-section document-preview-section">
          <label className="form-label">
            <FileText size={16} />
            <span>
              {consentMode === "autofill"
                ? t("consent.create.step2.templateSelectionTitle")
                : t("consent.create.step2.documentPreview")}
            </span>
          </label>
          {previewUrl ? (
            <div className="pdf-preview-container-large">
              {consentMode === "autofill" && selectedTemplate && (
                <div className="template-mapper-hint">
                  {t("consent.create.step2.templateSelectedHint", {
                    template: selectedTemplate.templateName,
                  })}
                </div>
              )}
              <PDFThumbnail
                pdfUrl={previewUrl}
                onClick={() => setShowPdfModal(true)}
              />
              <div className="preview-actions">
                <button
                  type="button"
                  className="button secondary button-icon"
                  onClick={() => setShowPdfModal(true)}
                >
                  <FileText size={16} />
                  <span>{t("consent.create.step2.viewFullDocument")}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="preview-placeholder">
              <FileText size={48} />
              <p>
                {consentMode === "autofill"
                  ? t("consent.create.step2.selectTemplateToPreview")
                  : t("consent.create.step2.selectDocumentToPreview")}
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
