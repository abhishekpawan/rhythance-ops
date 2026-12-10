import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { usePositionViewState } from "./usePositionViewState";

export function PositionViewEditModal(
  props: Pick<
    ReturnType<typeof usePositionViewState>,
    "showEditConfirmation" | "t" | "navigate" | "id" | "setShowEditConfirmation"
  >
) {
  const { id, navigate, setShowEditConfirmation, showEditConfirmation, t } =
    props;
  return (
    <>
      {showEditConfirmation && (
        <ConfirmationModal
          isOpen={showEditConfirmation}
          title={t("positionManagement.editPosition")}
          message={t("positionManagement.editPositionConfirm")}
          confirmText={t("buttons.edit")}
          cancelText={t("buttons.cancel")}
          onConfirm={() => {
            navigate(`/position-management/edit/${id}`);
          }}
          onCancel={() => {
            setShowEditConfirmation(false);
          }}
        />
      )}
    </>
  );
}
