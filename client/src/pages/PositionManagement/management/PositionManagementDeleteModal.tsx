import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { usePositionManagementState } from "./usePositionManagementState";
import type { createPositionManagementHandlers } from "./createPositionManagementHandlers";

export function PositionManagementDeleteModal(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    | "showDeleteConfirmation"
    | "t"
    | "positions"
    | "positionToDelete"
    | "deleteError"
    | "isDeleting"
    | "setShowDeleteConfirmation"
  > &
    Pick<
      ReturnType<typeof createPositionManagementHandlers>,
      "handleDeletePosition"
    >
) {
  const {
    deleteError,
    handleDeletePosition,
    isDeleting,
    positionToDelete,
    positions,
    setShowDeleteConfirmation,
    showDeleteConfirmation,
    t,
  } = props;
  const position = positions.find((p) => p.id === positionToDelete);
  return (
    <>
      <ConfirmationModal
        isOpen={showDeleteConfirmation}
        title={t("positionManagement.deleteModal.title")}
        message={`${t("positionManagement.deleteModal.message", {
          title: position?.title ?? "",
        })}${
          position?.isSubcategory
            ? `\n\n${t("positionManagement.deleteModal.subcategoryWarning")}`
            : ""
        }${
          deleteError
            ? `\n\n${t("positionManagement.deleteModal.error", {
                error: deleteError,
              })}`
            : ""
        }`}
        confirmText={
          isDeleting
            ? t("positionManagement.deleteModal.deleting")
            : t("positionManagement.deleteModal.confirm")
        }
        cancelText={t("positionManagement.deleteModal.cancel")}
        confirmButtonClass="danger"
        onConfirm={handleDeletePosition}
        onCancel={() => setShowDeleteConfirmation(false)}
      />
    </>
  );
}
