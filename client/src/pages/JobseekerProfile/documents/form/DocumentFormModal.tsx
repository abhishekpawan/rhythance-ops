import PDFViewerModal from "../../../../components/PDFViewerModal";
import type { useDocumentFormState } from "./useDocumentFormState";

export function DocumentFormModal(
  props: Pick<
    ReturnType<typeof useDocumentFormState>,
    | "selectedPdfUrl"
    | "selectedPdfName"
    | "isPdfModalOpen"
    | "setIsPdfModalOpen"
  >
) {
  const { isPdfModalOpen, selectedPdfName, selectedPdfUrl, setIsPdfModalOpen } =
    props;
  return (
    <>
      {/* PDF Viewer Modal */}
      <PDFViewerModal
        pdfUrl={selectedPdfUrl}
        documentName={selectedPdfName}
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
      />
    </>
  );
}
