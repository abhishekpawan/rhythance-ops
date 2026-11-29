import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useClientListState } from "./useClientListState";
import type { createListFilters } from "./createListFilters";
import type { createListActions } from "./createListActions";
import { useLanguage } from "../../../contexts/language/language-provider";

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
  const { t } = useLanguage();
  return (
    <>
      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        title={t("clientManagement.list.modals.deleteTitle")}
        message={`${t("clientManagement.list.modals.deleteMessage", {
          name: clientToDelete
            ? getFieldValue(clientToDelete, "companyName")
            : t("clientManagement.list.modals.unknown"),
        })}${
          deleteError
            ? `\n\n${t("clientManagement.list.modals.error", { error: deleteError })}`
            : ""
        }`}
        confirmText={
          isDeleting
            ? t("buttons.deleting")
            : t("clientManagement.list.modals.deleteTitle")
        }
        cancelText={t("buttons.cancel")}
        confirmButtonClass="danger"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />

      {/* Edit Confirmation Modal */}
      <ConfirmationModal
        isOpen={isEditModalOpen}
        title={t("clientManagement.list.modals.editTitle")}
        message={t("clientManagement.list.modals.editMessage", {
          name: clientToEdit
            ? getFieldValue(clientToEdit, "companyName")
            : t("clientManagement.list.modals.unknown"),
        })}
        confirmText={t("clientManagement.list.modals.editTitle")}
        cancelText={t("buttons.cancel")}
        confirmButtonClass="primary"
        onConfirm={handleConfirmEdit}
        onCancel={handleCancelEdit}
      />
    </>
  );
}
