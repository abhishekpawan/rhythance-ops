import { useLanguage } from "../../../contexts/language/language-provider";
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
  const { t } = useLanguage();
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
          title={t("clientForm.modal.unsavedChangesTitle")}
          message={t("clientForm.modal.unsavedChangesMessage")}
          confirmText={t("clientForm.modal.saveDraft")}
          cancelText={t("clientForm.modal.discard")}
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
