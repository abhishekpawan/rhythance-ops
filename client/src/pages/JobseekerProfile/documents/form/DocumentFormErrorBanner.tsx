import { AlertCircle } from "lucide-react";
import type { createDocumentFormHelpers } from "./createDocumentFormHelpers";
import type { useDocumentFormState } from "./useDocumentFormState";

export function DocumentFormErrorBanner(
  props: Pick<
    ReturnType<typeof createDocumentFormHelpers>,
    "shouldDisplayErrors" | "hasDocumentsError"
  > &
    Pick<ReturnType<typeof useDocumentFormState>, "allErrors" | "t">
) {
  const { allErrors, hasDocumentsError, shouldDisplayErrors, t } = props;
  return (
    <>
      {shouldDisplayErrors && hasDocumentsError && (
        <div className="documents-error-banner">
          <AlertCircle size={20} />
          <p className="error-message">
            {typeof allErrors.documents?.message === "string"
              ? allErrors.documents.message
              : t("profileCreate.documents.errorBanner")}
          </p>
        </div>
      )}
    </>
  );
}
