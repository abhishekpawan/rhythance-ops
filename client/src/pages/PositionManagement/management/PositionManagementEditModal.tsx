import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { usePositionManagementState } from "./usePositionManagementState";

export function PositionManagementEditModal(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    | "showEditConfirmation"
    | "t"
    | "navigate"
    | "positionToEdit"
    | "positions"
    | "setShowEditConfirmation"
    | "setPositionToEdit"
  >
) {
  const {
    navigate,
    positionToEdit,
    positions,
    setPositionToEdit,
    setShowEditConfirmation,
    showEditConfirmation,
    t,
  } = props;
  const position = positions.find((p) => p.id === positionToEdit);
  return (
    <>
      <ConfirmationModal
        isOpen={showEditConfirmation}
        title={t("positionManagement.editModal.title")}
        message={t("positionManagement.editModal.message", {
          title: position?.title ?? "",
        })}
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
