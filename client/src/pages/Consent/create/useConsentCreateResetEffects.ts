import { useEffect } from "react";
import type { useConsentCreateState } from "./useConsentCreateState";

export function useConsentCreateResetEffects(
  ctx: ReturnType<typeof useConsentCreateState>
) {
  const {
    setConsentMode,
    setCurrentStep,
    setDocumentSource,
    setError,
    setExistingTemplates,
    setMessage,
    setSelectedTemplateId,
    setStandardPdfUrl,
    setStep1Data,
    setStep2Data,
    setStep3Data,
    setTemplatePdfUrl,
    setTemplateSearch,
    standardPdfUrl,
    templatePdfUrl,
  } = ctx;
  // Reset form when component mounts
  useEffect(() => {
    setCurrentStep(1);
    setStep1Data({ recipientType: null });
    setStep2Data({
      fileName: "",
      file: null,
      selectedDocumentId: null,
      selectedDocumentPath: null,
    });
    setStep3Data({
      selectedRecipients: [],
    });
    setError(null);
    setMessage(null);
    setDocumentSource("existing");
    setConsentMode("standard");
    setStandardPdfUrl(null);
    setTemplatePdfUrl(null);
    setExistingTemplates([]);
    setTemplateSearch("");
    setSelectedTemplateId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, []);

  // Cleanup PDF URL when component unmounts
  useEffect(() => {
    return () => {
      if (standardPdfUrl && standardPdfUrl.startsWith("blob:")) {
        URL.revokeObjectURL(standardPdfUrl);
      }
      if (templatePdfUrl && templatePdfUrl.startsWith("blob:")) {
        URL.revokeObjectURL(templatePdfUrl);
      }
    };
  }, [standardPdfUrl, templatePdfUrl]);

  return {};
}
