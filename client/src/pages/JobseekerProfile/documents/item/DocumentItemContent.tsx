import { FileText, AlertCircle, Plus, Eye, Trash } from "lucide-react";
import {
  LIGHT_DOCUMENT_TYPE_ORDER,
  STANDARD_DOCUMENT_TYPE_ORDER,
} from "../documentTypes";
import { renderFileStatus } from "../documentHelpers";
import type { useDocumentItemState } from "./useDocumentItemState";
import type { createDocumentItemHandlers } from "./createDocumentItemHandlers";

export function DocumentItemContent(
  props: Pick<
    ReturnType<typeof useDocumentItemState>,
    | "documentLabel"
    | "previewError"
    | "t"
    | "index"
    | "isMandatoryDocument"
    | "resolvedDocumentType"
    | "isIdDocument"
    | "isWorkPermitDocument"
    | "register"
    | "mandatoryDocumentType"
    | "requiresWorkPermit"
    | "lightRules"
    | "fileError"
    | "isLoading"
    | "disableSubmit"
    | "documentFile"
    | "documentPath"
    | "currentDoc"
    | "getDocumentFieldError"
    | "localPdfUrl"
    | "isPreviewLoading"
  > &
    Pick<
      ReturnType<typeof createDocumentItemHandlers>,
      | "hasTypeError"
      | "handleFileChange"
      | "handlePreviewFile"
      | "handleReplaceFile"
    >
) {
  const {
    currentDoc,
    disableSubmit,
    documentFile,
    documentLabel,
    documentPath,
    fileError,
    getDocumentFieldError,
    handleFileChange,
    handlePreviewFile,
    handleReplaceFile,
    hasTypeError,
    index,
    isIdDocument,
    isLoading,
    isMandatoryDocument,
    isPreviewLoading,
    isWorkPermitDocument,
    lightRules,
    localPdfUrl,
    mandatoryDocumentType,
    previewError,
    register,
    requiresWorkPermit,
    resolvedDocumentType,
    t,
  } = props;
  return (
    <>
      <div className="document-content">
        <FileText size={18} className="document-icon" />
        <div className="document-upload-info">
          <div className="document-header">
            <h3>{documentLabel}</h3>
          </div>

          {/* Display preview error if any */}
          {previewError && (
            <p className="error-message preview-error">
              {t("profileCreate.documents.previewError").replace(
                "{{error}}",
                previewError
              )}
            </p>
          )}

          <div className="form-group document-type">
            <label
              htmlFor={`documentType-${index}`}
              className="form-label"
              data-required="*"
            >
              {t("profileCreate.documents.type")}
              {isMandatoryDocument && (
                <span className="mandatory-indicator">
                  (
                  {t("profileCreate.documents.mandatoryDocumentType").replace(
                    "{{type}}",
                    t(
                      `profileCreate.documents.documentTypes.${
                        resolvedDocumentType
                      }`
                    ).toLowerCase()
                  )}
                  )
                </span>
              )}
              {isIdDocument && (
                <span className="mandatory-indicator">
                  {" "}
                  ({t("profileCreate.documents.dlOrPassportMandatoryTitle")})
                </span>
              )}
              {isWorkPermitDocument && (
                <span className="mandatory-indicator">
                  {" "}
                  ({t("profileCreate.documents.documentTypes.work_permit")})
                </span>
              )}
            </label>
            {isMandatoryDocument ? (
              // Disabled input for mandatory documents
              <div className="mandatory-document-type-container">
                <input
                  type="text"
                  className="form-input mandatory-document-type"
                  value={t(
                    `profileCreate.documents.documentTypes.${
                      resolvedDocumentType
                    }`
                  )}
                  disabled
                  readOnly
                />
                <input
                  type="hidden"
                  {...register(`documents.${index}.documentType`)}
                  value={resolvedDocumentType}
                />
                <div className="mandatory-reason">
                  {mandatoryDocumentType === "sin"
                    ? t("profileCreate.documents.sinMandatoryReason")
                    : mandatoryDocumentType === "government_id"
                      ? t("profileCreate.documents.governmentIdMandatoryReason")
                      : mandatoryDocumentType === "work_permit" &&
                          requiresWorkPermit
                        ? t("profileCreate.documents.workPermitMandatoryReason")
                        : ""}
                </div>
              </div>
            ) : (
              // Regular select for optional documents
              <select
                id={`documentType-${index}`}
                className={`form-input${hasTypeError ? " error-input" : ""}`}
                {...register(`documents.${index}.documentType`)}
              >
                <option value="">
                  {t("profileCreate.documents.selectType")}
                </option>
                {(lightRules
                  ? LIGHT_DOCUMENT_TYPE_ORDER
                  : STANDARD_DOCUMENT_TYPE_ORDER
                ).map((type) => (
                  <option key={type} value={type}>
                    {t(`profileCreate.documents.documentTypes.${type}`)}
                  </option>
                ))}
              </select>
            )}
            {isIdDocument && (
              <div className="mandatory-reason">
                {t("profileCreate.documents.dlOrPassportMandatoryReason")}
              </div>
            )}
            {isWorkPermitDocument && (
              <div className="mandatory-reason">
                {t("profileCreate.documents.workPermitMandatoryReason")}
              </div>
            )}
          </div>

          <div className="form-group document-title">
            <label htmlFor={`documentTitle-${index}`} className="form-label">
              {t("profileCreate.documents.title")}
            </label>
            <input
              id={`documentTitle-${index}`}
              type="text"
              className="form-input"
              placeholder={t("profileCreate.documents.titlePlaceholder")}
              {...register(`documents.${index}.documentTitle`)}
            />
          </div>

          <div className="form-group">
            <label htmlFor={`documentNotes-${index}`} className="form-label">
              {t("profileCreate.documents.notes")}
            </label>
            <textarea
              id={`documentNotes-${index}`}
              className="form-input"
              placeholder={t("profileCreate.documents.notesPlaceholder")}
              rows={2}
              {...register(`documents.${index}.documentNotes`)}
            />
          </div>

          <div className="document-file-section">
            {/* Display file validation error */}
            {fileError && (
              <div className="attachment-error">
                <AlertCircle size={16} />
                <span>{fileError}</span>
              </div>
            )}

            <div className="file-upload-container">
              {/* Hidden file input */}
              <input
                id={`documentFile-${index}`}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="attachment-file-input"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFileChange(e);
                  }
                }}
                disabled={isLoading || disableSubmit}
              />

              {/* Styled upload button */}
              <label
                htmlFor={`documentFile-${index}`}
                className={`attachment-upload-button ${
                  isLoading || disableSubmit ? "disabled" : ""
                }`}
              >
                <Plus size={16} />
                {documentFile || documentPath
                  ? t("profileCreate.documents.replaceDocument")
                  : t("profileCreate.documents.uploadDocument")}
              </label>

              {renderFileStatus(currentDoc, t)}

              {getDocumentFieldError(index, "documentFile") && (
                <p className="error-message">
                  {getDocumentFieldError(index, "documentFile")}
                </p>
              )}
            </div>

            <div className="document-actions">
              {localPdfUrl && (
                <>
                  <button
                    type="button"
                    onClick={handlePreviewFile}
                    className="attachment-action-btn preview"
                    disabled={isLoading || isPreviewLoading || disableSubmit}
                    title={t("profileCreate.documents.preview")}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={handleReplaceFile}
                    className="attachment-action-btn delete"
                    disabled={isLoading}
                    title={t("profileCreate.documents.removeFile")}
                  >
                    <Trash size={16} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
