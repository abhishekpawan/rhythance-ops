import { ExistingDocument } from "./consentTemplateTypes";
import { deleteConsentTemplate } from "../../../services/api/consent";
import type { useConsentTemplateState } from "./useConsentTemplateState";
import type { useConsentTemplateData } from "./useConsentTemplateData";

export function createConsentTemplateDocumentHandlers(
  ctx: ReturnType<typeof useConsentTemplateState> &
    ReturnType<typeof useConsentTemplateData>
) {
  const {
    fetchExistingTemplates,
    getSignedUrl,
    resetMapper,
    setDeletingTemplateId,
    setDocumentSource,
    setError,
    setMessage,
    setPdfUrl,
    setSelectedDocumentId,
    setSelectedDocumentName,
    setSelectedDocumentPath,
    setSelectedFile,
    setTemplateToDelete,
    t,
    templateToDelete,
  } = ctx;
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setError(t("consent.create.messages.pdfOnly"));
      return;
    }

    setError(null);
    resetMapper();
    setSelectedFile(file);
    setSelectedDocumentId(null);
    setSelectedDocumentPath(null);
    setSelectedDocumentName(file.name);
    setDocumentSource("new");
    setPdfUrl(URL.createObjectURL(file));
  };

  const handleSelectExistingDocument = async (document: ExistingDocument) => {
    setError(null);
    resetMapper();

    let previewUrl = document.signedUrl;
    if (!previewUrl) {
      previewUrl = await getSignedUrl(document.filePath);
    }

    setPdfUrl(previewUrl || null);
    setSelectedFile(null);
    setSelectedDocumentId(document.id);
    setSelectedDocumentPath(document.filePath);
    setSelectedDocumentName(document.fileName);
    setDocumentSource("existing");
  };

  const handleDeleteTemplate = async () => {
    if (!templateToDelete) return;

    setDeletingTemplateId(templateToDelete.id);
    setError(null);
    setMessage(null);

    try {
      await deleteConsentTemplate(templateToDelete.id);
      setMessage(t("consent.templates.messages.templateDeleted"));
      setTemplateToDelete(null);
      await fetchExistingTemplates();
    } catch (err) {
      console.error("Error deleting consent template:", err);
      setError(
        err instanceof Error
          ? err.message
          : t("consent.templates.messages.failedToDeleteTemplate")
      );
    } finally {
      setDeletingTemplateId(null);
    }
  };

  return {
    handleFileChange,
    handleSelectExistingDocument,
    handleDeleteTemplate,
  };
}
