import { AppHeader } from "../../../components/AppHeader";
import { Save, ArrowLeft } from "lucide-react";
import { useLanguage } from "../../../contexts/language/language-provider";
import type { ClientCreateProps } from "./clientCreateProps";
import type { useClientCreateState } from "./useClientCreateState";
import type { createClientHandlers } from "./createClientHandlers";

export function ClientCreateHeader(
  props: Pick<Required<ClientCreateProps>, "isEditMode"> &
    Pick<
      ReturnType<typeof useClientCreateState>,
      "pageTitle" | "saving" | "hasUnsavedChanges" | "error" | "success"
    > &
    Pick<
      ReturnType<typeof createClientHandlers>,
      "handleSaveDraft" | "handleCancel"
    >
) {
  const { t } = useLanguage();
  const {
    error,
    handleCancel,
    handleSaveDraft,
    hasUnsavedChanges,
    isEditMode,
    pageTitle,
    saving,
    success,
  } = props;
  return (
    <>
      <AppHeader
        title={pageTitle}
        actions={
          <>
            {!isEditMode && (
              <button
                className="button secondary button-icon"
                onClick={handleSaveDraft}
                disabled={saving || !hasUnsavedChanges}
              >
                <Save size={16} />
                <span>
                  {saving
                    ? t("clientForm.buttons.saving")
                    : t("clientForm.buttons.saveDraft")}
                </span>
              </button>
            )}
            <button className="button button-icon" onClick={handleCancel}>
              <ArrowLeft size={16} />
              <span>{t("clientForm.buttons.backToClientManagement")}</span>
            </button>
          </>
        }
        statusMessage={error || success}
        statusType={error ? "error" : "success"}
      />
    </>
  );
}
