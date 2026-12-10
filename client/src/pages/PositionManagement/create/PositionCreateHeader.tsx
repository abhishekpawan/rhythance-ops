import { AppHeader } from "../../../components/AppHeader";
import { Save, ArrowLeft } from "lucide-react";
import type { usePositionCreateState } from "./usePositionCreateState";
import type { usePositionCreateProps } from "./usePositionCreateProps";
import type { createPositionCreateHandlers } from "./createPositionCreateHandlers";

export function PositionCreateHeader(
  props: Pick<
    ReturnType<typeof usePositionCreateState>,
    "pageTitle" | "saving" | "hasUnsavedChanges" | "t"
  > &
    Pick<ReturnType<typeof usePositionCreateProps>, "isEditMode"> &
    Pick<
      ReturnType<typeof createPositionCreateHandlers>,
      "handleSaveDraft" | "handleCancel"
    >
) {
  const {
    handleCancel,
    handleSaveDraft,
    hasUnsavedChanges,
    isEditMode,
    pageTitle,
    saving,
    t,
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
                    ? t("positionCreate.buttons.saving")
                    : t("positionCreate.buttons.saveDraft")}
                </span>
              </button>
            )}
            <button className="button button-icon" onClick={handleCancel}>
              <ArrowLeft size={16} />
              <span>
                {t("positionCreate.buttons.backToPositionManagement")}
              </span>
            </button>
          </>
        }
      />
    </>
  );
}
