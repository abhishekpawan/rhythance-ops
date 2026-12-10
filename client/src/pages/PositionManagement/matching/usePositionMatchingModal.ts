import { useCallback, useMemo } from "react";
import { PositionCandidate } from "../../../services/api/position";
import { AssignedJobseeker } from "./positionMatchingTypes";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingHandlers } from "./usePositionMatchingHandlers";

export function usePositionMatchingModal(
  ctx: ReturnType<typeof usePositionMatchingState> &
    ReturnType<typeof usePositionMatchingHandlers>
) {
  const {
    confirmationModal,
    handleAssignCandidate,
    handleRemoveCandidate,
    modalSendEmail,
    selectedPosition,
    sendEmailOnAssign,
    sendEmailOnRemove,
    setConfirmationModal,
    setModalSendEmail,
    t,
  } = ctx;
  // Helper to open/close modal
  const openConfirmationModal = useCallback(
    (
      action: "assign" | "remove",
      candidate: PositionCandidate | AssignedJobseeker
    ) => {
      if (action === "assign") {
        setModalSendEmail(sendEmailOnAssign);
      } else if (action === "remove") {
        setModalSendEmail(sendEmailOnRemove);
      }
      setConfirmationModal({
        isOpen: true,
        action,
        candidate,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sendEmailOnAssign, sendEmailOnRemove]
  );

  const closeConfirmationModal = useCallback(() => {
    setConfirmationModal({
      isOpen: false,
      action: null,
      candidate: null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Modal confirmation handler
  const handleModalConfirm = useCallback(async () => {
    if (!confirmationModal.candidate || !selectedPosition) return;

    // Save action/candidate locally before closing modal
    const { action, candidate } = confirmationModal;
    const shouldSendEmail = modalSendEmail;
    closeConfirmationModal();

    setTimeout(async () => {
      if (action === "assign") {
        await handleAssignCandidate(
          candidate as PositionCandidate,
          shouldSendEmail
        );
      } else if (action === "remove") {
        const id =
          (candidate as PositionCandidate).candidateId ||
          (candidate as AssignedJobseeker).userId;
        await handleRemoveCandidate(id, shouldSendEmail);
      }
    }, 0);
  }, [
    confirmationModal,
    selectedPosition,
    modalSendEmail,
    handleAssignCandidate,
    handleRemoveCandidate,
    closeConfirmationModal,
  ]);

  // Extracted modal candidate email with fallback
  const candidateEmailForModal = useMemo(() => {
    if (!confirmationModal.candidate) return t("positionMatching.candidate");
    const rawEmail =
      (confirmationModal.candidate as PositionCandidate).email ||
      (confirmationModal.candidate as AssignedJobseeker).email ||
      "";
    const isEmailSpecified =
      rawEmail &&
      rawEmail !== t("positionMatching.notSpecified") &&
      rawEmail.toLowerCase() !== "not specified";
    return isEmailSpecified ? rawEmail : t("positionMatching.candidate");
  }, [confirmationModal.candidate, t]);

  // Modal message builder
  const getConfirmationMessage = useCallback(() => {
    if (!confirmationModal.candidate || !selectedPosition) return "";
    const candidateName =
      (confirmationModal.candidate as PositionCandidate).name ||
      (confirmationModal.candidate as AssignedJobseeker).name ||
      "";
    const candidateEmail = candidateEmailForModal;
    const positionTitle = selectedPosition.title || "";
    const clientName =
      selectedPosition.clientName || t("positionMatching.unknownClient");
    if (confirmationModal.action === "assign") {
      if (modalSendEmail) {
        return t("positionMatching.modal.assignConfirmation", {
          candidateName,
          positionTitle,
          clientName,
          candidateEmail,
        });
      } else {
        return t("positionMatching.modal.assignConfirmationNoEmail", {
          candidateName,
          positionTitle,
          clientName,
        });
      }
    } else if (confirmationModal.action === "remove") {
      if (modalSendEmail) {
        return t("positionMatching.modal.removeConfirmation", {
          candidateName,
          positionTitle,
          clientName,
          candidateEmail,
        });
      } else {
        return t("positionMatching.modal.removeConfirmationNoEmail", {
          candidateName,
          positionTitle,
          clientName,
        });
      }
    }
    return "";
  }, [
    confirmationModal,
    selectedPosition,
    modalSendEmail,
    candidateEmailForModal,
    t,
  ]);

  return {
    openConfirmationModal,
    closeConfirmationModal,
    handleModalConfirm,
    candidateEmailForModal,
    getConfirmationMessage,
  };
}
