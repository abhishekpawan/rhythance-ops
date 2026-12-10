import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { usePositionManagementState } from "./usePositionManagementState";

export function PositionManagementEditModal(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    | "showEditConfirmation"
    | "t"
    | "navigate"
    | "positionToEdit"
    | "setShowEditConfirmation"
    | "setPositionToEdit"
  >
) {
  const {
    navigate,
    positionToEdit,
    setPositionToEdit,
    setShowEditConfirmation,
    showEditConfirmation,
    t,
  } = props;
  return (
    <>
      <ConfirmationModal
        isOpen={showEditConfirmation}
        title={t("positionManagement.editModal.title")}
        message={t("positionManagement.editModal.message", { title: "" })}
        confirmText={t("positionManagement.editModal.confirm")}
        cancelText={t("positionManagement.editModal.cancel")}
        confirmButtonClass="primary"
        onConfirm={() => {
          navigate(`/position-management/edit/${positionToEdit}`);
          setShowEditConfirmation(false);
        }}
        onCancel={() => {
          setPositionToEdit(null);
          setShowEditConfirmation(false);
        }}
      />
    </>
  );
}
