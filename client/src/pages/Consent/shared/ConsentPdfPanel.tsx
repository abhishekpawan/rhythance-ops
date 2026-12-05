import { FileText, ZoomOut, ZoomIn, RotateCw, AlertCircle } from "lucide-react";
import { Document, Page } from "react-pdf";
import { pdfDocumentOptions } from "../../../utils/pdfViewer";
import type { ConsentPdfState, createConsentPdf } from "./createConsentPdf";

/** The PDF panel of the signing page and of the onboarding page (their markup was the same). */
export function ConsentPdfPanel(
  props: Pick<ConsentPdfState, "t" | "scale" | "numPages"> & {
    pdfLoading: boolean;
    pdfUrl: string | null;
    pdfError: string | null;
    pageNumber: number;
    consentData: { document: { fileName: string } };
  } & Pick<
      ReturnType<typeof createConsentPdf>,
      | "zoomOut"
      | "zoomIn"
      | "resetZoom"
      | "onDocumentLoadSuccess"
      | "onDocumentLoadError"
      | "calculatePdfWidth"
      | "goToPrevPage"
      | "goToNextPage"
    >
) {
  const {
    calculatePdfWidth,
    consentData,
    goToNextPage,
    goToPrevPage,
    numPages,
    onDocumentLoadError,
    onDocumentLoadSuccess,
    pageNumber,
    pdfError,
    pdfLoading,
    pdfUrl,
    resetZoom,
    scale,
    t,
    zoomIn,
    zoomOut,
  } = props;
  return (
    <>
      {/* PDF Viewer Panel */}
      <div className="ccp-pdf-panel">
        <div className="ccp-pdf-header">
          <div className="ccp-pdf-title">
            <FileText className="ccp-pdf-icon" size={20} />
            <span>{consentData.document.fileName}</span>
          </div>
          <div className="ccp-pdf-controls">
            <button
              type="button"
              className="ccp-pdf-control-btn"
              onClick={zoomOut}
              title={t("buttons.zoomOut")}
              disabled={scale <= 0.5}
            >
              <ZoomOut size={16} />
            </button>
            <span className="ccp-zoom-indicator">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              className="ccp-pdf-control-btn"
              onClick={zoomIn}
              title={t("buttons.zoomIn")}
              disabled={scale >= 2.0}
            >
              <ZoomIn size={16} />
            </button>
            <button
              type="button"
              className="ccp-pdf-control-btn"
              onClick={resetZoom}
              title={t("buttons.resetZoom")}
            >
              <RotateCw size={16} />
            </button>
          </div>
        </div>

        <div className="ccp-pdf-viewer">
          {pdfLoading && !pdfUrl && (
            <div className="ccp-pdf-loading">
              <div
                className="ccp-skeleton-text"
                style={{
                  width: "100%",
                  height: "500px",
                  marginBottom: "16px",
                }}
              ></div>
              <div
                className="ccp-skeleton-text"
                style={{ width: "150px", height: "14px", margin: "0 auto" }}
              ></div>
            </div>
          )}

          {pdfError && (
            <div className="ccp-pdf-error">
              <AlertCircle size={24} />
              <p>{pdfError}</p>
            </div>
          )}

          {!pdfLoading && !pdfError && !pdfUrl && (
            <div className="ccp-pdf-error">
              <AlertCircle size={24} />
              <p>{t("consent.documentNotAvailable")}</p>
            </div>
          )}

          {pdfUrl && (
            <Document
              file={pdfUrl}
              options={pdfDocumentOptions}
              onLoadSuccess={onDocumentLoadSuccess}
              onLoadError={onDocumentLoadError}
              loading={t("consent.pdfViewer.loadingPdf")}
              error={t("consent.pdfViewer.pdfError")}
              noData={t("consent.pdfViewer.noPdf")}
              className="ccp-pdf-document"
            >
              <Page
                loading={t("consent.pdfViewer.loadingPage")}
                error={t("consent.pdfViewer.pageError")}
                noData={t("consent.pdfViewer.noPage")}
                pageNumber={pageNumber}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                className="ccp-pdf-page"
                width={calculatePdfWidth()}
                scale={scale}
              />
            </Document>
          )}
        </div>

        {numPages && numPages > 1 && (
          <div className="ccp-pdf-pagination">
            <button
              type="button"
              className="ccp-pdf-nav-btn"
              onClick={goToPrevPage}
              disabled={pageNumber <= 1}
            >
              {t("buttons.previous")}
            </button>
            <span className="ccp-page-indicator">
              {t("consent.pageOfPages", {
                current: pageNumber,
                total: numPages,
              })}
            </span>
            <button
              type="button"
              className="ccp-pdf-nav-btn"
              onClick={goToNextPage}
              disabled={pageNumber >= (numPages || 1)}
            >
              {t("buttons.next")}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
