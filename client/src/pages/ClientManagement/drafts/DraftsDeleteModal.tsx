import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useClientDraftsState } from "./useClientDraftsState";
import type { createDraftActions } from "./createDraftActions";

export function DraftsDeleteModal(
  props: Pick<
    ReturnType<typeof useClientDraftsState>,
    | "isDeleteModalOpen"
    | "draftToDelete"
    | "isDeleting"
    | "setIsDeleteModalOpen"
    | "setDraftToDelete"
  > &
    Pick<ReturnType<typeof createDraftActions>, "handleConfirmDelete">
) {
  const {
    draftToDelete,
    handleConfirmDelete,
    isDeleteModalOpen,
    isDeleting,
    setDraftToDelete,
    setIsDeleteModalOpen,
  } = props;
  return (
    <>
      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        title="Delete Draft"
        message={`Are you sure you want to delete this draft${
          draftToDelete?.companyName
            ? ` for "${draftToDelete.companyName}"`
            : ""
        }? This action cannot be undone.`}
        confirmText={isDeleting ? "Deleting..." : "Delete Draft"}
        cancelText="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setDraftToDelete(null);
        }}
      />
    </>
  );
}
