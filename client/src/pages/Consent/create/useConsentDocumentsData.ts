import { useCallback } from "react";
import {
  getConsentDocuments,
  getConsentTemplates,
} from "../../../services/api/consent";
import { supabase } from "../../../lib/supabaseClient";
import type { useConsentCreateState } from "./useConsentCreateState";

export function useConsentDocumentsData(
  ctx: ReturnType<typeof useConsentCreateState>
) {
  const {
    documentSearch,
    existingDocuments,
    existingTemplates,
    selectedTemplateId,
    setError,
    setExistingDocuments,
    setExistingTemplates,
    setLoadingDocuments,
    setLoadingTemplates,
    t,
    templateSearch,
    user,
  } = ctx;
  // Fetch existing consent documents uploaded by current user
  const fetchExistingDocuments = useCallback(async () => {
    if (!user?.id) return;

    setLoadingDocuments(true);
    try {
      // Use the API endpoint which handles authentication properly
      // Fetch all documents with a high limit to get all user's documents
      const response = await getConsentDocuments({
        page: 1,
        limit: 1000, // Get all documents
        search: "",
      });

      // Filter to only show documents uploaded by current user
      const userDocuments = response.documents.filter(
        (doc) => doc.uploadedBy === user.id
      );

      // Get signed URLs for preview
      const documentsWithUrls = await Promise.all(
        userDocuments.map(async (doc) => {
          try {
            const decodedPath = doc.filePath.replace(/&#x2F;/g, "/");
            const { data: signedUrlData } = await supabase.storage
              .from("consent-documents")
              .createSignedUrl(decodedPath, 300);

            return {
              id: doc.id,
              fileName: doc.fileName,
              filePath: doc.filePath,
              createdAt: doc.createdAt,
              signedUrl: signedUrlData?.signedUrl || null,
            };
          } catch (err) {
            console.error("Error getting signed URL for document:", err);
            return {
              id: doc.id,
              fileName: doc.fileName,
              filePath: doc.filePath,
              createdAt: doc.createdAt,
              signedUrl: null,
            };
          }
        })
      );

      setExistingDocuments(documentsWithUrls);
    } catch (err) {
      console.error("Error fetching existing documents:", err);
      setError(t("consent.create.messages.failedToFetchDocuments"));
    } finally {
      setLoadingDocuments(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [user?.id, t]);

  const fetchExistingTemplates = useCallback(async () => {
    setLoadingTemplates(true);
    try {
      const response = await getConsentTemplates();
      setExistingTemplates(response.templates);
    } catch (err) {
      console.error("Error fetching consent templates:", err);
      setError(t("consent.templates.messages.failedToFetchTemplates"));
    } finally {
      setLoadingTemplates(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [t]);

  // Filter existing documents based on search
  const filteredDocuments = existingDocuments.filter((doc) => {
    if (!documentSearch) return true;
    const searchLower = documentSearch.toLowerCase();
    return doc.fileName.toLowerCase().includes(searchLower);
  });

  const selectedTemplate =
    existingTemplates.find((template) => template.id === selectedTemplateId) ||
    null;
  const hasSelectedTemplate = !!selectedTemplate;

  const filteredTemplates = existingTemplates.filter((template) => {
    if (!templateSearch) return true;
    const searchLower = templateSearch.toLowerCase();
    return (
      template.templateName.toLowerCase().includes(searchLower) ||
      template.fileName.toLowerCase().includes(searchLower)
    );
  });

  return {
    fetchExistingDocuments,
    fetchExistingTemplates,
    filteredDocuments,
    selectedTemplate,
    hasSelectedTemplate,
    filteredTemplates,
  };
}
