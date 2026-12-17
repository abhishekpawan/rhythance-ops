import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useManagementState } from "./useManagementState";
import type { createManagementHandlers } from "./createManagementHandlers";

export function ManagementModals(
  props: Pick<
    ReturnType<typeof useManagementState>,
    | "isDeleteModalOpen"
    | "t"
    | "profileToDelete"
    | "deleteError"
    | "isDeleting"
    | "isEditModalOpen"
    | "profileToEdit"
  > &
    Pick<
      ReturnType<typeof createManagementHandlers>,
      | "handleConfirmDelete"
      | "handleCancelDelete"
      | "handleConfirmEdit"
      | "handleCancelEdit"
    >
) {
  const {
    deleteError,
    handleCancelDelete,
    handleCancelEdit,
    handleConfirmDelete,
    handleConfirmEdit,
    isDeleteModalOpen,
    isDeleting,
    isEditModalOpen,
    profileToDelete,
    profileToEdit,
    t,
  } = props;
  return (
    <>
      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        title={t("jobseekerManagement.deleteModal.title")}
        message={t("jobseekerManagement.deleteModal.message", {
          name: profileToDelete?.name || "",
          error: deleteError
            ? `\n\n${t("jobseekerManagement.deleteModal.error", {
                error: deleteError,
              })}`
            : "",
        })}
        confirmText={
          isDeleting
            ? t("jobseekerManagement.deleteModal.deleting")
            : t("jobseekerManagement.deleteModal.confirm")
        }
        cancelText={t("jobseekerManagement.deleteModal.cancel")}
        confirmButtonClass="danger"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
      {/* Edit Confirmation Modal */}
      <ConfirmationModal
        isOpen={isEditModalOpen}
        title={t("jobseekerManagement.editModal.title")}
        message={t("jobseekerManagement.editModal.message", {
          name: profileToEdit?.name || "",
        })}
        confirmText={t("jobseekerManagement.editModal.confirm")}
        cancelText={t("jobseekerManagement.editModal.cancel")}
        confirmButtonClass="primary"
        onConfirm={handleConfirmEdit}
        onCancel={handleCancelEdit}
      />
    </>
  );
}
