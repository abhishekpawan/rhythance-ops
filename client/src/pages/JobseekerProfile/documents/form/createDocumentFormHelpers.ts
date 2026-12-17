import { decodePath, shouldShowError } from "../documentHelpers";
import { supabase } from "../../../../lib/supabaseClient";
import { DocumentFieldError, DocumentItemData } from "../documentTypes";
import type { useDocumentFormState } from "./useDocumentFormState";
import type { useDocumentFormInitEffects } from "./useDocumentFormInitEffects";

export function createDocumentFormHelpers(
  ctx: ReturnType<typeof useDocumentFormState> &
    ReturnType<typeof useDocumentFormInitEffects>
) {
  const {
    allErrors,
    allFields,
    append,
    forceShowErrors,
    isSubmitted,
    remove,
    safeTrigger,
    setIsPdfModalOpen,
    setSelectedPdfName,
    setSelectedPdfUrl,
    setUserInteracted,
    setValue,
    submitCount,
    userInteracted,
  } = ctx;
  // Function to get signed URL for a document
  const getSignedUrl = async (documentPath: string): Promise<string | null> => {
    try {
      // Decode the path before using it
      const decodedPath = decodePath(documentPath);

      if (!decodedPath) {
        console.error(
          "Cannot get signed URL: document path is missing or invalid."
        );
        return null;
      }

      const { data, error } = await supabase.storage
        .from("jobseeker-documents")
        .createSignedUrl(decodedPath, 300); // 5 minutes expiry

      if (error) {
        console.error("Error creating signed URL:", error);
        return null;
      }

      return data?.signedUrl || null;
    } catch (err) {
      console.error("Error in getSignedUrl:", err);
      return null;
    }
  };

  const handlePreviewPdf = (url: string | null, name: string) => {
    if (url) {
      setSelectedPdfUrl(url);
      setSelectedPdfName(name);
      setIsPdfModalOpen(true);
    }
  };

  // Get if an error should be displayed
  const getDocumentFieldError = (
    index: number,
    fieldName: string
  ): string | undefined => {
    if (!allErrors.documents) {
      return undefined;
    }
    const documentsErrors = allErrors.documents as Record<
      string,
      Record<string, DocumentFieldError>
    >;
    // Check if the error exists at the specific index and field
    if (documentsErrors[index] && documentsErrors[index][fieldName]) {
      const errorMessage = String(documentsErrors[index][fieldName].message);
      return errorMessage;
    }
    return undefined;
  };

  const handleAddDocument = () => {
    setUserInteracted(true);
    append({
      documentType: "",
      documentTitle: "",
      documentNotes: "",
      id: crypto.randomUUID(),
    } as DocumentItemData);
  };

  const handleFileChange = (index: number, file: File) => {
    setUserInteracted(true);
    setValue(`documents.${index}.documentFile`, file);
    setValue(`documents.${index}.documentPath`, undefined);
    setValue(`documents.${index}.documentFileName`, file.name);

    // Trigger validation after file change
    safeTrigger("documents");
  };

  // Function to handle document item removal
  const handleRemoveDocument = (index: number) => {
    setUserInteracted(true);
    remove(index);
  };

  // Check if we have document-level errors
  const hasDocumentsError = shouldShowError("documents", allErrors, allFields);

  // Should we show document errors?
  const shouldDisplayErrors =
    isSubmitted || submitCount > 0 || userInteracted || forceShowErrors;

  return {
    getSignedUrl,
    handlePreviewPdf,
    getDocumentFieldError,
    handleAddDocument,
    handleFileChange,
    handleRemoveDocument,
    hasDocumentsError,
    shouldDisplayErrors,
  };
}
