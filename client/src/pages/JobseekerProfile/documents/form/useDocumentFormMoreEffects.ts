import { useEffect } from "react";
import { DocumentItemData, PDFCache } from "../documentTypes";
import type { useDocumentFormState } from "./useDocumentFormState";
import type { useDocumentFormInitEffects } from "./useDocumentFormInitEffects";
import type { createDocumentFormHelpers } from "./createDocumentFormHelpers";

export function useDocumentFormMoreEffects(
  ctx: ReturnType<typeof useDocumentFormState> &
    ReturnType<typeof useDocumentFormInitEffects> &
    ReturnType<typeof createDocumentFormHelpers>
) {
  const {
    fields,
    getSignedUrl,
    getValues,
    initialLoading,
    isEditMode,
    isSubmitted,
    safeTrigger,
    setForceShowErrors,
    setLoadingPdfs,
    setPdfCache,
    submitCount,
    userInteracted,
  } = ctx;
  // Force validation check after mount
  useEffect(() => {
    // Skip auto-validation in edit mode to prevent accidental form submission
    if (isEditMode || initialLoading.current) {
      return;
    }

    const timer = setTimeout(() => {
      // Check if we already have documents with no file
      const documents = getValues().documents || [];

      if (documents.length > 0) {
        // Check if any document is missing a file
        const hasMissingFile = documents.some(
          (doc) => !doc.documentFile && !doc.documentPath
        );

        // Only validate if form was actually submitted, not just because documents are initialized
        if ((isSubmitted || submitCount > 0) && hasMissingFile) {
          safeTrigger("documents");
          setForceShowErrors(true);
        } else if (documents.length > 0 && !hasMissingFile) {
          safeTrigger("documents");
        }
      }
    }, 500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeTrigger, isSubmitted, submitCount, getValues, isEditMode]);

  // Track when a document is added or removed
  useEffect(() => {
    if (fields.length > 0) {
      // Only trigger validation if user has interacted or form was submitted
      if (userInteracted || isSubmitted || submitCount > 0) {
        safeTrigger("documents");
      }
    }
  }, [fields.length, safeTrigger, userInteracted, isSubmitted, submitCount]);

  // Effect to load cached URLs for existing documents
  useEffect(() => {
    const documents = fields as DocumentItemData[];

    if (documents && documents.length > 0) {
      // Add a flag to prevent automatic form submission during document loading
      let isMounted = true;

      const loadPdfs = async () => {
        if (!isMounted) return;

        setLoadingPdfs(true);
        const newCache: PDFCache = {};

        try {
          // Process all documents with paths in parallel
          await Promise.all(
            documents.map(async (doc) => {
              if (doc.documentPath && isMounted) {
                try {
                  const signedUrl = await getSignedUrl(doc.documentPath);
                  if (signedUrl && isMounted) {
                    newCache[doc.documentPath] = signedUrl;
                  }
                } catch (err) {
                  console.error(
                    `Error getting signed URL for ${doc.documentPath}:`,
                    err
                  );
                }
              }
            })
          );

          if (isMounted) {
            setPdfCache(newCache);
          }
        } catch (err) {
          console.error("Error loading PDFs:", err);
        } finally {
          if (isMounted) {
            setLoadingPdfs(false);

            // Prevent triggering validation or form submission in edit mode
            if (!isEditMode) {
              // Only trigger validation in create mode if needed
              if ((isSubmitted || submitCount > 0) && !isEditMode) {
                safeTrigger("documents");
              }
            }
          }
        }
      };

      // Add a longer delay in edit mode to ensure the component is fully mounted
      // and prevent accidental validation triggering
      const loadTimeout = setTimeout(
        () => {
          loadPdfs();
        },
        isEditMode ? 700 : 200
      );

      // Cleanup function to prevent updates after unmount
      return () => {
        isMounted = false;
        clearTimeout(loadTimeout);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, isEditMode, isSubmitted, submitCount, safeTrigger]);

  // Add an escape hatch to prevent accidental form submission in edit mode
  useEffect(() => {
    if (!isEditMode) return;

    // Function to intercept form submissions
    const interceptFormSubmission = (e: Event) => {
      if (initialLoading.current) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    };

    // Find the closest form element
    const formElement = document.querySelector("form");
    if (formElement) {
      formElement.addEventListener("submit", interceptFormSubmission, true);

      return () => {
        formElement.removeEventListener(
          "submit",
          interceptFormSubmission,
          true
        );
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode]);

  return {};
}
