import { isImageFile } from "../documentHelpers";
import PDFThumbnail from "../../../../components/PDFThumbnail";
import { FileWarning, Trash } from "lucide-react";
import type { useDocumentItemState } from "./useDocumentItemState";
import type { createDocumentItemHandlers } from "./createDocumentItemHandlers";

export function DocumentItemPreview(
  props: Pick<
    ReturnType<typeof useDocumentItemState>,
    | "isPreviewLoading"
    | "t"
    | "localPdfUrl"
    | "documentFile"
    | "documentFileName"
    | "documentTitle"
    | "hasFileError"
    | "index"
    | "lightRules"
    | "isMandatoryDocument"
    | "remove"
    | "documentLabel"
  > &
    Pick<ReturnType<typeof createDocumentItemHandlers>, "handlePreviewFile">
) {
  const {
    documentFile,
    documentFileName,
    documentLabel,
    documentTitle,
    handlePreviewFile,
    hasFileError,
    index,
    isMandatoryDocument,
    isPreviewLoading,
    lightRules,
    localPdfUrl,
    remove,
    t,
  } = props;
  return (
    <>
      <div className="document-preview-container">
        {isPreviewLoading ? (
          <div className="document-preview-loading">
            <span className="loading-spinner"></span>
            <span>{t("profileCreate.documents.loadingPreview")}</span>
          </div>
        ) : localPdfUrl ? (
          isImageFile(documentFile || documentFileName) ? (
            <div className="image-thumbnail" onClick={handlePreviewFile}>
              <img
                src={localPdfUrl}
                alt={documentTitle || t("common.user")}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  cursor: "pointer",
                  borderRadius: "4px",
                }}
              />
            </div>
          ) : (
            <PDFThumbnail pdfUrl={localPdfUrl} onClick={handlePreviewFile} />
          )
        ) : (
          <div
            className={`document-preview-placeholder${
              hasFileError ? " document-preview-error" : ""
            }`}
            onClick={() => {
              // Trigger the file input when clicking the placeholder if no file is selected
              const fileInput = document.getElementById(
                `documentFile-${index}`
              ) as HTMLInputElement;
              if (fileInput) fileInput.click();
            }}
          >
            <FileWarning
              size={40}
              className="document-preview-placeholder-icon"
            />
            <span>
              {hasFileError
                ? t("profileCreate.documents.documentRequired")
                : t("profileCreate.documents.noFileSelected")}
            </span>
            <span className="upload-note">
              {t("profileCreate.documents.clickToUpload")}
            </span>
          </div>
        )}

        <div className="remove-document-container">
          {(lightRules ? index > 0 : !isMandatoryDocument) ? (
            <button
              type="button"
              className="button attachment-upload-button"
              onClick={() => remove(index)}
            >
              <Trash size={16} />{" "}
              {t("profileCreate.documents.remove").replace(
                "{{documentLabel}}",
                documentLabel
              )}
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
