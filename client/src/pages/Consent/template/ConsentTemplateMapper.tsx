import { Document, Page } from "react-pdf";
import { pdfDocumentOptions } from "../../../utils/pdfViewer";
import { FileText } from "lucide-react";
import type { useConsentTemplateState } from "./useConsentTemplateState";
import type { useConsentTemplateData } from "./useConsentTemplateData";
import type { createConsentTemplateMapper } from "./createConsentTemplateMapper";

export function ConsentTemplateMapper(
  props: Pick<
    ReturnType<typeof useConsentTemplateState>,
    | "pdfUrl"
    | "t"
    | "setTemplatePageNumber"
    | "templatePageNumber"
    | "templatePages"
    | "templateError"
    | "templateCanvasRef"
    | "templateLoading"
    | "fields"
    | "activeFieldId"
    | "setShowPdfModal"
  > &
    Pick<ReturnType<typeof useConsentTemplateData>, "activeField"> &
    Pick<
      ReturnType<typeof createConsentTemplateMapper>,
      | "handleTemplateCanvasClick"
      | "onTemplateLoadSuccess"
      | "onTemplateLoadError"
    >
) {
  const {
    activeField,
    activeFieldId,
    fields,
    handleTemplateCanvasClick,
    onTemplateLoadError,
    onTemplateLoadSuccess,
    pdfUrl,
    setShowPdfModal,
    setTemplatePageNumber,
    t,
    templateCanvasRef,
    templateError,
    templateLoading,
    templatePageNumber,
    templatePages,
  } = props;
  return (
    <>
      {pdfUrl ? (
        <div className="template-mapper-container">
          <p className="template-mapper-description">
            {activeField
              ? t("consent.templates.activeFieldHint", {
                  field: activeField.label,
                })
              : t("consent.templates.selectFieldHint")}
          </p>

          <div className="template-page-controls">
            <button
              type="button"
              className="button secondary"
              onClick={() =>
                setTemplatePageNumber((prev) => Math.max(1, prev - 1))
              }
              disabled={templatePageNumber <= 1}
            >
              {t("consent.pagination.previous")}
            </button>
            <span className="template-page-indicator">
              {t("consent.pageOfPages", {
                current: templatePageNumber,
                total: templatePages,
              })}
            </span>
            <button
              type="button"
              className="button secondary"
              onClick={() =>
                setTemplatePageNumber((prev) =>
                  Math.min(templatePages, prev + 1)
                )
              }
              disabled={templatePageNumber >= templatePages}
            >
              {t("consent.pagination.next")}
            </button>
          </div>

          {templateError && (
            <div className="error-message template-mapper-error">
              {templateError}
            </div>
          )}

          <div
            ref={templateCanvasRef}
            className={`template-canvas ${templateLoading ? "loading" : ""} ${
              !activeField ? "inactive" : ""
            }`}
            onClick={handleTemplateCanvasClick}
          >
            <Document
              file={pdfUrl}
              options={pdfDocumentOptions}
              onLoadSuccess={onTemplateLoadSuccess}
              onLoadError={onTemplateLoadError}
              loading={null}
              error={t("consent.pdfViewer.pdfError")}
              noData={t("consent.pdfViewer.noPdf")}
              className="template-pdf-document"
            >
              <Page
                loading={t("consent.pdfViewer.loadingPage")}
                error={t("consent.pdfViewer.pageError")}
                noData={t("consent.pdfViewer.noPage")}
                pageNumber={templatePageNumber}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                width={460}
              />
            </Document>

            {fields.map((field) => {
              if (
                field.page !== templatePageNumber ||
                field.xPct === undefined ||
                field.yPct === undefined
              ) {
                return null;
              }

              return (
                <div
                  key={`marker-${field.id}`}
                  className={`template-field-marker ${
                    activeFieldId === field.id ? "active" : ""
                  }`}
                  style={{
                    left: `${field.xPct * 100}%`,
                    top: `${field.yPct * 100}%`,
                    fontSize: `${field.size}px`,
                    lineHeight: 1,
                    transform: `translate(0, -${Math.round(
                      field.size * 0.72
                    )}px)`,
                  }}
                >
                  <span>{field.previewValue || field.label}</span>
                </div>
              );
            })}
          </div>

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
          <p>{t("consent.create.step2.selectDocumentToMap")}</p>
        </div>
      )}
    </>
  );
}
