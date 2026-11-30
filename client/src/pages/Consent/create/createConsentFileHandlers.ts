import { ExistingDocument, ExistingTemplate } from "./consentCreateTypes";
import { supabase } from "../../../lib/supabaseClient";
import type { useConsentCreateState } from "./useConsentCreateState";

export function createConsentFileHandlers(
  ctx: ReturnType<typeof useConsentCreateState>
) {
  const {
    setDocumentSource,
    setError,
    setExistingTemplates,
    setSelectedTemplateId,
    setStandardPdfUrl,
    setStep2Data,
    setTemplatePdfUrl,
    t,
  } = ctx;
  // Removed handleStep1Submit - now automatically moving to step 2 on selection

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (file.type !== "application/pdf") {
        setError(t("consent.create.messages.pdfOnly"));
        return;
      }

      // Clear any previous error
      setError(null);

      // Create URL for PDF preview
      const url = URL.createObjectURL(file);
      setStandardPdfUrl(url);

      setStep2Data((prev) => ({
        ...prev,
        file,
        fileName: file.name,
        selectedDocumentId: null,
        selectedDocumentPath: null,
      }));
      setSelectedTemplateId(null);
      setTemplatePdfUrl(null);
      setDocumentSource("new");
    }
  };

  const handleSelectExistingDocument = async (document: ExistingDocument) => {
    setError(null);

    // Get signed URL for preview if not already available
    let previewUrl = document.signedUrl;
    if (!previewUrl) {
      try {
        const decodedPath = document.filePath.replace(/&#x2F;/g, "/");
        const { data: signedUrlData } = await supabase.storage
          .from("consent-documents")
          .createSignedUrl(decodedPath, 300);
        previewUrl = signedUrlData?.signedUrl || null;
      } catch (err) {
        console.error("Error getting signed URL:", err);
      }
    }

    setStandardPdfUrl(previewUrl || null);
    setStep2Data((prev) => ({
      ...prev,
      file: null,
      fileName: document.fileName,
      selectedDocumentId: document.id,
      selectedDocumentPath: document.filePath,
    }));
    setSelectedTemplateId(null);
    setTemplatePdfUrl(null);
    setDocumentSource("existing");
  };

  const handleSelectTemplate = async (template: ExistingTemplate) => {
    setError(null);

    let previewUrl = template.signedUrl;
    if (!previewUrl) {
      try {
        const decodedPath = template.filePath.replace(/&#x2F;/g, "/");
        const { data: signedUrlData } = await supabase.storage
          .from("consent-documents")
          .createSignedUrl(decodedPath, 300);
        previewUrl = signedUrlData?.signedUrl || null;
      } catch (err) {
        console.error("Error getting signed URL for template:", err);
      }
    }

    setExistingTemplates((prev) =>
      prev.map((item) =>
        item.id === template.id ? { ...item, signedUrl: previewUrl } : item
      )
    );

    setSelectedTemplateId(template.id);
    setTemplatePdfUrl(previewUrl || null);
  };

  return {
    handleFileChange,
    handleSelectExistingDocument,
    handleSelectTemplate,
  };
}
