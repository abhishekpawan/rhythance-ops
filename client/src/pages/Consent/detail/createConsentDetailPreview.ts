import { supabase } from "../../../lib/supabaseClient";
import { ConsentRecord } from "../../../services/api/consent";
import type { useConsentDetailState } from "./useConsentDetailState";

export function createConsentDetailPreview(
  ctx: ReturnType<typeof useConsentDetailState>
) {
  const {
    document,
    setError,
    setLoadingPdf,
    setMessage,
    setPdfDocumentName,
    setPdfUrl,
    setShowPdfModal,
    t,
  } = ctx;
  // Helper function to decode HTML entities from file paths
  const decodeFilePath = (filePath: string): string => {
    // Decode HTML entities like &#x2F; back to /
    return filePath
      .replace(/&#x2F;/g, "/")
      .replace(/&#x5C;/g, "\\")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"');
  };

  // Function to generate signed URL for document preview
  const getSignedUrl = async (filePath: string): Promise<string | null> => {
    try {
      // Decode HTML entities from the file path
      const decodedPath = decodeFilePath(filePath);

      const { data, error } = await supabase.storage
        .from("consent-documents")
        .createSignedUrl(decodedPath, 300); // 5 minutes expiry

      if (error) {
        return null;
      }

      return data?.signedUrl || null;
    } catch (err) {
      console.error("Error in getSignedUrl:", err);
      return null;
    }
  };

  // Handle document preview
  const handlePreviewDocument = async () => {
    if (!document?.filePath) {
      setError(t("consent.detail.noDocumentPath"));
      return;
    }

    setLoadingPdf(true);
    try {
      const signedUrl = await getSignedUrl(document.filePath);
      if (signedUrl) {
        setPdfUrl(signedUrl);
        setPdfDocumentName(document.fileName);
        setShowPdfModal(true);
      } else {
        setError(t("consent.detail.failedToGeneratePreview"));
      }
    } catch (err) {
      setError(t("consent.detail.failedToLoadPreview"));
    } finally {
      setLoadingPdf(false);
    }
  };

  const handlePreviewRecipientDocument = async (
    record: ConsentRecord,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    event.stopPropagation();

    if (!record.filledDocumentFilePath) {
      setMessage(t("consent.detail.recipientDocumentNotReady"));
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    setLoadingPdf(true);
    setError(null);

    try {
      const signedUrl = await getSignedUrl(record.filledDocumentFilePath);
      if (!signedUrl) {
        setError(t("consent.detail.failedToGeneratePreview"));
        return;
      }

      setPdfUrl(signedUrl);
      setPdfDocumentName(
        record.filledDocumentFileName ||
          `${record.entityName || t("consent.common.unknown")} - ${document?.fileName || "Consent"}`
      );
      setShowPdfModal(true);
    } catch (err) {
      setError(t("consent.detail.failedToLoadPreview"));
    } finally {
      setLoadingPdf(false);
    }
  };

  return {
    decodeFilePath,
    getSignedUrl,
    handlePreviewDocument,
    handlePreviewRecipientDocument,
  };
}
