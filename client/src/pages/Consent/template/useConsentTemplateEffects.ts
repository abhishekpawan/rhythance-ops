import { useEffect } from "react";
import type { useConsentTemplateState } from "./useConsentTemplateState";
import type { useConsentTemplateData } from "./useConsentTemplateData";

export function useConsentTemplateEffects(
  ctx: ReturnType<typeof useConsentTemplateState> &
    ReturnType<typeof useConsentTemplateData>
) {
  const {
    fetchExistingDocuments,
    fetchExistingTemplates,
    isAdmin,
    navigate,
    pdfUrl,
  } = ctx;
  useEffect(() => {
    if (!isAdmin) {
      navigate("/consent-dashboard");
    }
  }, [isAdmin, navigate]);

  useEffect(() => {
    fetchExistingDocuments();
    fetchExistingTemplates();
  }, [fetchExistingDocuments, fetchExistingTemplates]);

  useEffect(() => {
    return () => {
      if (pdfUrl && pdfUrl.startsWith("blob:")) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  return {};
}
