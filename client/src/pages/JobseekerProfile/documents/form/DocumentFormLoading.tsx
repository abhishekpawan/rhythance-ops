import type { useDocumentFormState } from "./useDocumentFormState";

export function DocumentFormLoading(
  props: Pick<ReturnType<typeof useDocumentFormState>, "loadingPdfs" | "t">
) {
  const { loadingPdfs, t } = props;
  return (
    <>
      {loadingPdfs && (
        <div className="loading-pdfs">
          <div className="pdf-loading-spinner"></div>
          <p>{t("profileCreate.documents.loadingDocumentPreviews")}</p>
        </div>
      )}
    </>
  );
}
