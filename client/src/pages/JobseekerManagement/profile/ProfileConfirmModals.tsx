import PDFViewerModal from "../../../components/PDFViewerModal";
import { ConfirmationModal } from "../../../components/ConfirmationModal";
import type { useProfileState } from "./useProfileState";
import type { createProfileActions } from "./createProfileActions";

export function ProfileConfirmModals(
  props: Pick<
    ReturnType<typeof useProfileState>,
    | "selectedPdfUrl"
    | "selectedPdfName"
    | "isPdfModalOpen"
    | "setIsPdfModalOpen"
    | "isEditConfirmationOpen"
    | "t"
    | "setIsEditConfirmationOpen"
    | "isDeleteConfirmationOpen"
    | "isDeleting"
    | "setIsDeleteConfirmationOpen"
  > &
    Pick<
      ReturnType<typeof createProfileActions>,
      "confirmEdit" | "confirmDelete"
    >
) {
  const {
    confirmDelete,
    confirmEdit,
    isDeleteConfirmationOpen,
    isDeleting,
    isEditConfirmationOpen,
    isPdfModalOpen,
    selectedPdfName,
    selectedPdfUrl,
    setIsDeleteConfirmationOpen,
    setIsEditConfirmationOpen,
    setIsPdfModalOpen,
    t,
  } = props;
  return (
    <>
      {/* PDF Viewer Modal */}
      <PDFViewerModal
        pdfUrl={selectedPdfUrl}
        documentName={selectedPdfName}
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
      />

      {/* Edit Confirmation Modal for Jobseekers */}
      <ConfirmationModal
        isOpen={isEditConfirmationOpen}
        title={t("jobSeekerProfile.profileStatusChangeNoticeTitle")}
        message={t("jobSeekerProfile.profileStatusChangeNoticeMessage")}
        confirmText={t("jobSeekerProfile.continueToEdit")}
        cancelText={t("jobSeekerProfile.cancel")}
        confirmButtonClass="primary"
        onConfirm={confirmEdit}
        onCancel={() => setIsEditConfirmationOpen(false)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteConfirmationOpen}
        title={t("jobSeekerProfile.deleteProfileTitle")}
        message={t("jobSeekerProfile.deleteProfileMessage")}
        confirmText={
          isDeleting
            ? t("jobSeekerProfile.deleting")
            : t("jobSeekerProfile.deleteProfile")
        }
        cancelText={t("jobSeekerProfile.cancel")}
        confirmButtonClass="danger"
        onConfirm={confirmDelete}
        onCancel={() => setIsDeleteConfirmationOpen(false)}
      />
    </>
  );
}
