import { Plus } from "lucide-react";
import type { useDocumentFormState } from "./useDocumentFormState";
import type { createDocumentFormHelpers } from "./createDocumentFormHelpers";

export function DocumentFormAdd(
  props: Pick<ReturnType<typeof useDocumentFormState>, "disableSubmit" | "t"> &
    Pick<ReturnType<typeof createDocumentFormHelpers>, "handleAddDocument">
) {
  const { disableSubmit, handleAddDocument, t } = props;
  return (
    <>
      <div className="add-document-container">
        <button
          type="button"
          className={`attachment-upload-button ${
            disableSubmit ? "disabled" : ""
          }`}
          onClick={handleAddDocument}
          disabled={disableSubmit}
        >
          <Plus size={16} /> {t("profileCreate.documents.addAnotherDocument")}
        </button>
      </div>
    </>
  );
}
