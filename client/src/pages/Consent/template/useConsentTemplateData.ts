import { useCallback } from "react";
import { FieldType } from "./consentTemplateTypes";
import { decodeFilePath } from "../decodeFilePath";
import { supabase } from "../../../lib/supabaseClient";
import {
  getConsentDocuments,
  getConsentTemplates,
} from "../../../services/api/consent";
import type { useConsentTemplateState } from "./useConsentTemplateState";

export function useConsentTemplateData(
  ctx: ReturnType<typeof useConsentTemplateState>
) {
  const {
    activeFieldId,
    fields,
    setActiveFieldId,
    setError,
    setExistingDocuments,
    setExistingTemplates,
    setFields,
    setLoadingDocuments,
    setLoadingTemplates,
    setTemplateError,
    setTemplateLoading,
    setTemplatePageNumber,
    setTemplatePages,
    t,
  } = ctx;
  const activeField =
    fields.find((field) => field.id === activeFieldId) || null;

  const getDefaultFieldLabel = useCallback(
    (fieldType: FieldType) =>
      fieldType === "consentedName"
        ? t("consent.create.step2.placeNameField")
        : t("consent.create.step2.placeDateField"),
    [t]
  );

  const getDefaultPreviewValue = useCallback(
    (fieldType: FieldType) =>
      fieldType === "consentedName"
        ? "John Doe"
        : new Date().toISOString().slice(0, 10),
    []
  );

  const resetMapper = useCallback(() => {
    setFields([]);
    setActiveFieldId(null);
    setTemplatePages(1);
    setTemplatePageNumber(1);
    setTemplateLoading(true);
    setTemplateError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, []);

  const getSignedUrl = useCallback(
    async (filePath: string): Promise<string | null> => {
      const decodedPath = decodeFilePath(filePath);
      const { data, error: signedUrlError } = await supabase.storage
        .from("consent-documents")
        .createSignedUrl(decodedPath, 300);

      if (signedUrlError) {
        return null;
      }

      return data?.signedUrl || null;
    },
    []
  );

  const fetchExistingDocuments = useCallback(async () => {
    setLoadingDocuments(true);
    try {
      const response = await getConsentDocuments({
        page: 1,
        limit: 1000,
        search: "",
      });

      const pdfDocuments = response.documents.filter((doc) =>
        doc.fileName.toLowerCase().endsWith(".pdf")
      );

      const documentsWithUrls = await Promise.all(
        pdfDocuments.map(async (doc) => ({
          id: doc.id,
          fileName: doc.fileName,
          filePath: doc.filePath,
          createdAt: doc.createdAt,
          signedUrl: await getSignedUrl(doc.filePath),
        }))
      );

      setExistingDocuments(documentsWithUrls);
    } catch (err) {
      console.error("Error fetching existing documents:", err);
      setError(t("consent.create.messages.failedToFetchDocuments"));
    } finally {
      setLoadingDocuments(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [getSignedUrl, t]);

  const fetchExistingTemplates = useCallback(async () => {
    setLoadingTemplates(true);
    try {
      const response = await getConsentTemplates({ includeInactive: true });
      setExistingTemplates(response.templates);
    } catch (err) {
      console.error("Error fetching consent templates:", err);
      setError(t("consent.templates.messages.failedToFetchTemplates"));
    } finally {
      setLoadingTemplates(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [t]);

  return {
    activeField,
    getDefaultFieldLabel,
    getDefaultPreviewValue,
    resetMapper,
    getSignedUrl,
    fetchExistingDocuments,
    fetchExistingTemplates,
  };
}
