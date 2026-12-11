import { ConfirmationModal } from "../../../components/ConfirmationModal";
import { positionHasEnded } from "../../../utils/positionEnded";
import { ModalWarning } from "../PositionMatchingNotices";
import { positionDay } from "../positionDates";
import { PositionCandidate } from "../../../services/api/position";
import { Mail } from "lucide-react";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingModal } from "./usePositionMatchingModal";

export function PositionMatchingModal(
  props: Pick<
    ReturnType<typeof usePositionMatchingState>,
    | "confirmationModal"
    | "t"
    | "language"
    | "selectedPosition"
    | "modalSendEmail"
    | "setModalSendEmail"
    | "setSendEmailOnAssign"
    | "setSendEmailOnRemove"
  > &
    Pick<
      ReturnType<typeof usePositionMatchingModal>,
      | "getConfirmationMessage"
      | "handleModalConfirm"
      | "closeConfirmationModal"
      | "candidateEmailForModal"
    >
) {
  const {
    candidateEmailForModal,
    closeConfirmationModal,
    confirmationModal,
    getConfirmationMessage,
    handleModalConfirm,
    language,
    modalSendEmail,
    selectedPosition,
    setModalSendEmail,
    setSendEmailOnAssign,
    setSendEmailOnRemove,
    t,
  } = props;
  return (
    <>
      <ConfirmationModal
        isOpen={confirmationModal.isOpen}
        title={
          confirmationModal.action === "assign"
            ? t("positionMatching.modal.confirmAssignment")
            : t("positionMatching.modal.confirmRemoval")
        }
        message={getConfirmationMessage()}
        confirmText={
          confirmationModal.action === "assign"
            ? t("buttons.assign")
            : t("buttons.remove")
        }
        confirmButtonClass={
          confirmationModal.action === "assign" ? "success" : "danger"
        }
        cancelText={t("buttons.cancel")}
        onConfirm={handleModalConfirm}
        onCancel={closeConfirmationModal}
      >
        {confirmationModal.action === "assign" && (
          <div className="modal-checkbox-container">
            {positionHasEnded(selectedPosition?.endDate) && (
              <ModalWarning
                text={t("positionMatching.modal.positionEndedWarning", {
                  date: positionDay(selectedPosition?.endDate, language),
                })}
              />
            )}
            {confirmationModal.candidate &&
              (confirmationModal.candidate as PositionCandidate).isAvailable ===
                false && (
                <ModalWarning
                  text={t("positionMatching.modal.candidateUnavailableWarning")}
                />
              )}
            <label className="modal-checkbox-label">
              <input
                type="checkbox"
                checked={modalSendEmail}
                onChange={(e) => {
                  setModalSendEmail(e.target.checked);
                  setSendEmailOnAssign(e.target.checked);
                }}
                className="modal-checkbox-input"
              />
              <Mail size={16} />
              <span>{t("positionMatching.modal.sendEmailCheckbox")}</span>
            </label>
            <span className="modal-checkbox-hint">
              {modalSendEmail
                ? t("positionMatching.modal.emailWillBeSent", {
                    email: candidateEmailForModal,
                  })
                : t("positionMatching.modal.emailWillNotBeSent")}
            </span>
          </div>
        )}
        {confirmationModal.action === "remove" && (
          <div className="modal-checkbox-container">
            <label className="modal-checkbox-label">
              <input
                type="checkbox"
                checked={modalSendEmail}
                onChange={(e) => {
                  setModalSendEmail(e.target.checked);
                  setSendEmailOnRemove(e.target.checked);
                }}
                className="modal-checkbox-input"
              />
              <Mail size={16} />
              <span>
                {t("positionMatching.modal.sendRemovalEmailCheckbox")}
              </span>
            </label>
            <span className="modal-checkbox-hint">
              {modalSendEmail
                ? t("positionMatching.modal.removalEmailWillBeSent", {
                    email: candidateEmailForModal,
                  })
                : t("positionMatching.modal.removalEmailWillNotBeSent")}
            </span>
          </div>
        )}
      </ConfirmationModal>
    </>
  );
}
