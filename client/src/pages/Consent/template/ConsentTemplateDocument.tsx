import { Upload } from "lucide-react";
import { formatConsentListDate } from "../consentDates";
import { DocumentSourceToggle } from "../shared/DocumentSourceToggle";
import { ExistingItemsPicker } from "../shared/ExistingItemsPicker";
import { PdfUploadArea } from "../shared/PdfUploadArea";
import type { useConsentTemplateState } from "./useConsentTemplateState";
import type { useConsentTemplateData } from "./useConsentTemplateData";
import type { createConsentTemplateMapper } from "./createConsentTemplateMapper";
import type { createConsentTemplateDocumentHandlers } from "./createConsentTemplateDocumentHandlers";

export function ConsentTemplateDocument(
  props: Pick<
    ReturnType<typeof useConsentTemplateState>,
    | "t"
    | "language"
    | "documentSource"
    | "setDocumentSource"
    | "setSelectedDocumentId"
    | "setSelectedDocumentPath"
    | "setSelectedDocumentName"
    | "setSelectedFile"
    | "setPdfUrl"
    | "setError"
    | "documentSearch"
    | "setDocumentSearch"
    | "loadingDocuments"
    | "selectedDocumentId"
    | "selectedFile"
  > &
    Pick<ReturnType<typeof useConsentTemplateData>, "resetMapper"> &
    Pick<ReturnType<typeof createConsentTemplateMapper>, "filteredDocuments"> &
    Pick<
      ReturnType<typeof createConsentTemplateDocumentHandlers>,
      "handleSelectExistingDocument" | "handleFileChange"
    >
) {
  const {
    documentSearch,
    documentSource,
    filteredDocuments,
    handleFileChange,
    handleSelectExistingDocument,
    language,
    loadingDocuments,
    resetMapper,
    selectedDocumentId,
    selectedFile,
    setDocumentSearch,
    setDocumentSource,
    setError,
    setPdfUrl,
    setSelectedDocumentId,
    setSelectedDocumentName,
    setSelectedDocumentPath,
    setSelectedFile,
    t,
  } = props;
  return (
    <>
      <div className="form-section document-form-section">
        <label className="form-label">
          <Upload size={16} />
          <span>{t("consent.create.step2.uploadDocument")}</span>
        </label>

        <DocumentSourceToggle
          t={t}
          documentSource={documentSource}
          onChooseNew={() => {
            setDocumentSource("new");
            setSelectedDocumentId(null);
            setSelectedDocumentPath(null);
            setSelectedDocumentName("");
            setSelectedFile(null);
            setPdfUrl(null);
            resetMapper();
            setError(null);
          }}
          onChooseExisting={() => {
            setDocumentSource("existing");
            setSelectedFile(null);
            setSelectedDocumentName("");
            setPdfUrl(null);
            resetMapper();
            setError(null);
          }}
        />

        {documentSource === "existing" && (
          <ExistingItemsPicker
            placeholder={t("consent.create.step2.searchDocuments")}
            search={documentSearch}
            onSearch={setDocumentSearch}
            loading={loadingDocuments}
            loadingText={t("consent.create.step2.loadingDocuments")}
            items={filteredDocuments}
            emptyText={
              documentSearch
                ? t("consent.create.step2.noDocumentsMatch")
                : t("consent.create.step2.noDocumentsFound")
            }
            selectedId={selectedDocumentId}
            onSelect={handleSelectExistingDocument}
            title={(doc) => doc.fileName}
            detail={(doc) => formatConsentListDate(doc.createdAt, language)}
          />
        )}

        {documentSource === "new" && (
          <PdfUploadArea
            t={t}
            inputId="template-document-upload"
            fileName={selectedFile ? selectedFile.name : undefined}
            onChange={handleFileChange}
          />
        )}
      </div>
    </>
  );
}
