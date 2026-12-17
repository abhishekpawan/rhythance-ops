import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE } from "../documentTypes";
import { formatFileSize, decodePath } from "../documentHelpers";
import { ChangeEvent } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import type { useDocumentItemState } from "./useDocumentItemState";

export function createDocumentItemHandlers(
  ctx: ReturnType<typeof useDocumentItemState>
) {
  const {
    documentFileName,
    documentPath,
    getDocumentFieldError,
    hasFileError,
    index,
    localPdfUrl,
    onFileChange,
    onPreviewPdf,
    setFileError,
    setIsPreviewLoading,
    setLocalPdfUrl,
    setPreviewError,
    setValue,
    t,
  } = ctx;
  // Helper function to validate file
  const validateFile = (file: File): string | null => {
    // Check file type
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      return t("profileCreate.documents.invalidFileType");
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return t("profileCreate.documents.fileSizeExceeded").replace(
        "{{size}}",
        formatFileSize(file.size, t)
      );
    }

    return null;
  };

  // Modified handleFileChange to use the new prop
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];

      // Validate file and set error state instead of using alert
      const validationError = validateFile(file);
      if (validationError) {
        setFileError(validationError);
        e.target.value = "";
        return;
      }

      // Clear any previous error
      setFileError(null);

      // Call the parent's file change handler
      onFileChange(file);
    }
  };

  // Handle replacing a file
  const handleReplaceFile = () => {
    // First revoke any existing object URL to prevent memory leaks
    if (localPdfUrl && localPdfUrl.startsWith("blob:")) {
      URL.revokeObjectURL(localPdfUrl);
      setLocalPdfUrl(null);
    }

    // Important: Set state to null first to avoid React rendering with stale data
    setLocalPdfUrl(null);

    // Then clear all form values related to the file
    setValue(`documents.${index}.documentPath`, undefined);
    setValue(`documents.${index}.documentFileName`, undefined);
    setValue(`documents.${index}.documentFile`, undefined);

    // Reset the file input element
    const fileInput = document.getElementById(
      `documentFile-${index}`
    ) as HTMLInputElement;
    if (fileInput) {
      fileInput.value = "";
    }
  };

  // Handler for file preview that uses the modal instead of opening in a new tab
  const handlePreviewFile = async () => {
    if (localPdfUrl) {
      // Use the local URL or cached URL directly
      onPreviewPdf(localPdfUrl, documentFileName || t("common.user"));
      return;
    }

    // If no local URL but we have a path, try to get a signed URL
    if (documentPath) {
      // Decode the path before using it
      const decodedPath = decodePath(documentPath);

      if (!decodedPath) {
        console.error("Preview attempted with no valid documentPath.");
        setPreviewError(t("profileCreate.documents.cannotPreview"));
        return;
      }

      setIsPreviewLoading(true);
      setPreviewError(null);
      try {
        // Generate a signed URL (expires in 300 seconds)
        const { data, error } = await supabase.storage
          .from("jobseeker-documents")
          .createSignedUrl(decodedPath, 300);

        if (error) {
          console.error("Supabase createSignedUrl error:", error);
          throw error;
        }

        if (data?.signedUrl) {
          onPreviewPdf(data.signedUrl, documentFileName || t("common.user"));
        } else {
          throw new Error(
            t("profileCreate.documents.couldNotRetrieveSignedUrl")
          );
        }
      } catch (err) {
        console.error("Error in handlePreviewFile:", err);
        setPreviewError(
          err instanceof Error
            ? err.message
            : t("profileCreate.documents.couldNotGeneratePreview")
        );
      } finally {
        setIsPreviewLoading(false);
      }
    }
  };

  // Check if this document has any validation errors
  const hasTypeError =
    getDocumentFieldError(index, "documentType") !== undefined;
  const hasAnyError = hasFileError || hasTypeError;

  return {
    validateFile,
    handleFileChange,
    handleReplaceFile,
    handlePreviewFile,
    hasTypeError,
    hasAnyError,
  };
}
