import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useClientListState } from "./useClientListState";
import type { createListFilters } from "./createListFilters";
import type { createListActions } from "./createListActions";

export function ClientListModals(
  props: Pick<
    ReturnType<typeof useClientListState>,
    | "isDeleteModalOpen"
    | "clientToDelete"
    | "deleteError"
    | "isDeleting"
    | "isEditModalOpen"
    | "clientToEdit"
  > &
    Pick<ReturnType<typeof createListFilters>, "getFieldValue"> &
    Pick<
      ReturnType<typeof createListActions>,
      | "handleConfirmDelete"
      | "handleCancelDelete"
      | "handleConfirmEdit"
      | "handleCancelEdit"
    >
) {
  const {
    clientToDelete,
    clientToEdit,
    deleteError,
    getFieldValue,
    handleCancelDelete,
    handleCancelEdit,
    handleConfirmDelete,
    handleConfirmEdit,
    isDeleteModalOpen,
    isDeleting,
    isEditModalOpen,
  } = props;
  return (
    <>
      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        title="Delete Client"
        message={`Are you sure you want to delete the client "${
          clientToDelete
            ? getFieldValue(clientToDelete, "companyName")
            : "Unknown"
        }"? This action cannot be undone.${
          deleteError ? `\n\nError: ${deleteError}` : ""
        }`}
        confirmText={isDeleting ? "Deleting..." : "Delete Client"}
        cancelText="Cancel"
        confirmButtonClass="danger"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />

      {/* Edit Confirmation Modal */}
      <ConfirmationModal
        isOpen={isEditModalOpen}
        title="Edit Client"
        message={`Are you sure you want to edit the client "${
          clientToEdit ? getFieldValue(clientToEdit, "companyName") : "Unknown"
        }"? You will be redirected to the client editor.`}
        confirmText="Edit Client"
        cancelText="Cancel"
        confirmButtonClass="primary"
        onConfirm={handleConfirmEdit}
        onCancel={handleCancelEdit}
      />
    </>
  );
}
