import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useClientCreateState } from "./useClientCreateState";
import type { createClientHandlers } from "./createClientHandlers";

export function ExitConfirmationModal(
  props: Pick<
    ReturnType<typeof useClientCreateState>,
    "showExitConfirmation" | "setShowExitConfirmation"
  > &
    Pick<
      ReturnType<typeof createClientHandlers>,
      "handleSaveDraft" | "navigateBack"
    >
) {
  const {
    handleSaveDraft,
    navigateBack,
    setShowExitConfirmation,
    showExitConfirmation,
  } = props;
  return (
    <>
      {showExitConfirmation && (
        <ConfirmationModal
          isOpen={showExitConfirmation}
          title="Unsaved Changes"
          message="You have unsaved changes. Do you want to save your draft before leaving?"
          confirmText="Save Draft"
          cancelText="Discard"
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
