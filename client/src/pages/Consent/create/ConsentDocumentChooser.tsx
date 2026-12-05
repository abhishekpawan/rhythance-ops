import { formatConsentListDate } from "../consentDates";
import { DocumentSourceToggle } from "../shared/DocumentSourceToggle";
import { ExistingItemsPicker } from "../shared/ExistingItemsPicker";
import { PdfUploadArea } from "../shared/PdfUploadArea";
import type { useConsentCreateState } from "./useConsentCreateState";
import type { useConsentDocumentsData } from "./useConsentDocumentsData";
import type { createConsentFileHandlers } from "./createConsentFileHandlers";

export function ConsentDocumentChooser(
  props: Pick<
    ReturnType<typeof useConsentCreateState>,
    | "consentMode"
    | "language"
    | "documentSource"
    | "setDocumentSource"
    | "setStep2Data"
    | "setStandardPdfUrl"
    | "setError"
    | "t"
    | "documentSearch"
    | "setDocumentSearch"
    | "loadingDocuments"
    | "step2Data"
    | "templateSearch"
    | "setTemplateSearch"
    | "loadingTemplates"
    | "selectedTemplateId"
  > &
    Pick<
      ReturnType<typeof useConsentDocumentsData>,
      "filteredDocuments" | "filteredTemplates"
    > &
    Pick<
      ReturnType<typeof createConsentFileHandlers>,
      | "handleSelectExistingDocument"
      | "handleFileChange"
      | "handleSelectTemplate"
    >
) {
  const {
    consentMode,
    documentSearch,
    documentSource,
    filteredDocuments,
    filteredTemplates,
    handleFileChange,
    handleSelectExistingDocument,
    handleSelectTemplate,
    language,
    loadingDocuments,
    loadingTemplates,
    selectedTemplateId,
    setDocumentSearch,
    setDocumentSource,
    setError,
    setStandardPdfUrl,
    setStep2Data,
    setTemplateSearch,
    step2Data,
    t,
    templateSearch,
  } = props;
  return (
    <>
      {consentMode === "standard" ? (
        <>
          {/* Document Source Selection */}
          <DocumentSourceToggle
            t={t}
            documentSource={documentSource}
            onChooseNew={() => {
              setDocumentSource("new");
              setStep2Data((prev) => ({
                ...prev,
                selectedDocumentId: null,
                selectedDocumentPath: null,
                file: null,
                fileName: "",
              }));
              setStandardPdfUrl(null);
              setError(null);
            }}
            onChooseExisting={() => {
              setDocumentSource("existing");
              setStep2Data((prev) => ({
                ...prev,
                file: null,
                fileName: "",
              }));
              setStandardPdfUrl(null);
              setError(null);
            }}
          />

          {/* Existing Documents Selection */}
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
              selectedId={step2Data.selectedDocumentId}
              onSelect={handleSelectExistingDocument}
              title={(doc) => doc.fileName}
              detail={(doc) => formatConsentListDate(doc.createdAt, language)}
            />
          )}

          {/* New File Upload */}
          {documentSource === "new" && (
            <PdfUploadArea
              t={t}
              inputId="document-upload"
              fileName={step2Data.file ? step2Data.file.name : undefined}
              onChange={handleFileChange}
            />
          )}
        </>
      ) : (
        <ExistingItemsPicker
          placeholder={t("consent.templates.searchTemplates")}
          search={templateSearch}
          onSearch={setTemplateSearch}
          loading={loadingTemplates}
          loadingText={t("consent.templates.loadingTemplates")}
          items={filteredTemplates}
          emptyText={t("consent.templates.noTemplatesFound")}
          selectedId={selectedTemplateId}
          onSelect={handleSelectTemplate}
          title={(template) => template.templateName}
          detail={(template) => template.fileName}
        />
      )}
    </>
  );
}
