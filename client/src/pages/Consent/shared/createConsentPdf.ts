import type { Dispatch, SetStateAction } from "react";
import type { useLanguage } from "../../../contexts/language/language-provider";

/** What the PDF viewer of the signing page and of the onboarding page reads and sets (both pages keep this state). */
export interface ConsentPdfState {
  t: ReturnType<typeof useLanguage>["t"];
  numPages: number | null;
  scale: number;
  windowSize: { width: number; height: number };
  setNumPages: Dispatch<SetStateAction<number | null>>;
  setPageNumber: Dispatch<SetStateAction<number>>;
  setPdfError: Dispatch<SetStateAction<string | null>>;
  setPdfLoading: Dispatch<SetStateAction<boolean>>;
  setScale: Dispatch<SetStateAction<number>>;
}

/** The viewer's handlers (shared by the signing page and the onboarding page, R-7b step 7). */
export function createConsentPdf(ctx: ConsentPdfState) {
  const {
    numPages,
    scale,
    setNumPages,
    setPageNumber,
    setPdfError,
    setPdfLoading,
    setScale,
    t,
    windowSize,
  } = ctx;
  // PDF viewer functions
  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPdfLoading(false);
    setPdfError(null);
  };

  const onDocumentLoadError = (error: Error) => {
    console.error("Error loading PDF:", error);
    setPdfError(t("consent.pdfLoadError"));
    setPdfLoading(false);
  };

  const goToPrevPage = () => setPageNumber((prev) => Math.max(prev - 1, 1));
  const goToNextPage = () =>
    setPageNumber((prev) => Math.min(prev + 1, numPages || 1));
  const zoomIn = () => setScale((prev) => Math.min(prev + 0.1, 2.0));
  const zoomOut = () => setScale((prev) => Math.max(prev - 0.1, 0.5));
  const resetZoom = () => setScale(1.0);

  const calculatePdfWidth = () => {
    const containerWidth = Math.min(windowSize.width * 0.65, 750);
    return containerWidth * scale;
  };

  return {
    onDocumentLoadSuccess,
    onDocumentLoadError,
    goToPrevPage,
    goToNextPage,
    zoomIn,
    zoomOut,
    resetZoom,
    calculatePdfWidth,
  };
}
