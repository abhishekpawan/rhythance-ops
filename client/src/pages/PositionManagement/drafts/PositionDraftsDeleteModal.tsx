import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { usePositionDraftsState } from "./usePositionDraftsState";
import type { createPositionDraftsHandlers } from "./createPositionDraftsHandlers";

export function PositionDraftsDeleteModal(
  props: Pick<
    ReturnType<typeof usePositionDraftsState>,
    "showDeleteConfirmation" | "t" | "setShowDeleteConfirmation"
  > &
    Pick<ReturnType<typeof createPositionDraftsHandlers>, "handleDeleteDraft">
) {
  const {
    handleDeleteDraft,
    setShowDeleteConfirmation,
    showDeleteConfirmation,
    t,
  } = props;
  return (
    <>
      {showDeleteConfirmation && (
        <ConfirmationModal
          isOpen={showDeleteConfirmation}
          title={t("positionDrafts.modal.deleteDraft")}
          message={t("positionDrafts.modal.deleteConfirmation")}
          confirmText={t("positionDrafts.modal.deleteDraft")}
          cancelText={t("buttons.cancel")}
          confirmButtonClass="danger"
          onConfirm={handleDeleteDraft}
          onCancel={() => setShowDeleteConfirmation(false)}
        />
      )}
    </>
  );
}
