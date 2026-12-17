import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useDraftsState } from "./useDraftsState";
import type { createDraftsHandlers } from "./createDraftsHandlers";

export function DraftsDeleteModal(
  props: Pick<
    ReturnType<typeof useDraftsState>,
    "showDeleteConfirmation" | "t" | "setShowDeleteConfirmation"
  > &
    Pick<ReturnType<typeof createDraftsHandlers>, "handleDeleteDraft">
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
          title={t("jobseekerDrafts.deleteModal.title")}
          message={t("jobseekerDrafts.deleteModal.message")}
          confirmText={t("jobseekerDrafts.deleteModal.confirmText")}
          cancelText={t("jobseekerDrafts.deleteModal.cancelText")}
          confirmButtonClass="danger"
          onConfirm={handleDeleteDraft}
          onCancel={() => setShowDeleteConfirmation(false)}
        />
      )}
    </>
  );
}
