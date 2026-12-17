import { useEffect } from "react";
import type { useDocumentItemState } from "./useDocumentItemState";

export function useDocumentItemPreviewEffect(
  ctx: ReturnType<typeof useDocumentItemState>
) {
  const { documentFile, documentPath, pdfCache, setLocalPdfUrl } = ctx;
  // Update local PDF URL when a new file is selected or from cache when document path changes
  useEffect(() => {
    let objectUrl: string | null = null;

    if (documentPath && pdfCache[documentPath]) {
      setLocalPdfUrl(pdfCache[documentPath]);
    } else if (documentFile instanceof File) {
      // Generate a local object URL for the new file
      objectUrl = URL.createObjectURL(documentFile);
      setLocalPdfUrl(objectUrl);
    } else {
      setLocalPdfUrl(null);
    }

    // Cleanup function to revoke URL when component unmounts or dependencies change
    return () => {
      if (objectUrl && objectUrl.startsWith("blob:")) {
        URL.revokeObjectURL(objectUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentPath, documentFile, pdfCache]);

  return {};
}
