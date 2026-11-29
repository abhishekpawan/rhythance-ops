import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useClientDraftsState } from "./useClientDraftsState";
import type { createDraftActions } from "./createDraftActions";
import { useLanguage } from "../../../contexts/language/language-provider";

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
  const { t } = useLanguage();
  return (
    <>
      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        title={t("clientManagement.drafts.modal.title")}
        message={
          draftToDelete?.companyName
            ? t("clientManagement.drafts.modal.messageFor", {
                name: draftToDelete.companyName,
              })
            : t("clientManagement.drafts.modal.message")
        }
        confirmText={
          isDeleting
            ? t("buttons.deleting")
            : t("clientManagement.drafts.modal.title")
        }
        cancelText={t("buttons.cancel")}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setDraftToDelete(null);
        }}
      />
    </>
  );
}
