import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { usePositionCreateState } from "./usePositionCreateState";
import type { createPositionCreateHandlers } from "./createPositionCreateHandlers";

export function PositionCreateExitModal(
  props: Pick<
    ReturnType<typeof usePositionCreateState>,
    "showExitConfirmation" | "t" | "setShowExitConfirmation"
  > &
    Pick<
      ReturnType<typeof createPositionCreateHandlers>,
      "handleSaveDraft" | "navigateBack"
    >
) {
  const {
    handleSaveDraft,
    navigateBack,
    setShowExitConfirmation,
    showExitConfirmation,
    t,
  } = props;
  return (
    <>
      {showExitConfirmation && (
        <ConfirmationModal
          isOpen={showExitConfirmation}
          title={t("positionCreate.modal.unsavedChanges")}
          message={t("positionCreate.modal.unsavedChangesMessage")}
          confirmText={t("positionCreate.buttons.saveDraft")}
          cancelText={t("positionCreate.buttons.discard")}
          onConfirm={async () => {
            await handleSaveDraft();
            setShowExitConfirmation(false);
            navigateBack();
          }}
          onCancel={() => {
            setShowExitConfirmation(false);
            navigateBack();
          }}
        />
      )}
    </>
  );
}
