import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { createSubmitHandlers } from "./createSubmitHandlers";

export function ProfileCreateSubmitModal(
  props: Pick<
    ReturnType<typeof useProfileCreateState>,
    | "isSubmitConfirmationOpen"
    | "setIsSubmitConfirmationOpen"
    | "formDataToSubmit"
  > &
    Pick<ReturnType<typeof useProfileCreateBase>, "t"> &
    Pick<ReturnType<typeof createSubmitHandlers>, "submitFormData">
) {
  const {
    formDataToSubmit,
    isSubmitConfirmationOpen,
    setIsSubmitConfirmationOpen,
    submitFormData,
    t,
  } = props;
  return (
    <>
      {/* Submit Confirmation Modal for Jobseekers */}
      <ConfirmationModal
        isOpen={isSubmitConfirmationOpen}
        title={t("profileCreate.profileStatusChangeNoticeTitle")}
        message={t("profileCreate.profileStatusChangeNoticeMessage")}
        confirmText={t("profileCreate.submitChanges")}
        cancelText={t("buttons.cancel")}
        confirmButtonClass="primary"
        onConfirm={() => {
          setIsSubmitConfirmationOpen(false);
          if (formDataToSubmit) {
            submitFormData(formDataToSubmit);
          }
        }}
        onCancel={() => setIsSubmitConfirmationOpen(false)}
      />
    </>
  );
}
