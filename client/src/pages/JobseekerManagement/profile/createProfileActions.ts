import {
  deleteJobseeker,
  activateJobseeker,
} from "../../../services/api/jobseeker";
import type { useProfileState } from "./useProfileState";
import type { createProfileStatusHandlers } from "./createProfileStatusHandlers";

export function createProfileActions(
  ctx: ReturnType<typeof useProfileState> &
    ReturnType<typeof createProfileStatusHandlers>
) {
  const {
    handleStatusUpdate,
    id,
    isJobSeeker,
    navigate,
    profile,
    rejectionReason,
    selectedStatus,
    setExpandedNotesIds,
    setIsActivating,
    setIsDeleteConfirmationOpen,
    setIsDeleting,
    setIsEditConfirmationOpen,
    setIsStatusModalOpen,
    setProfile,
    setRejectionReason,
    setRejectionReasonError,
    setSelectedStatus,
    setUpdateStatus,
    t,
  } = ctx;
  const handleEditProfile = () => {
    if (!id) return;

    // If the user is a jobseeker, show confirmation dialog
    if (isJobSeeker) {
      setIsEditConfirmationOpen(true);
    } else {
      // For recruiters/admins, go directly to edit
      navigate(`/jobseekers/${id}/edit`);
    }
  };

  const confirmEdit = () => {
    // Close the modal and navigate to the edit page
    setIsEditConfirmationOpen(false);
    if (id) {
      navigate(`/jobseekers/${id}/edit`);
    }
  };

  const handleDeleteProfile = () => {
    if (!id) return;
    setIsDeleteConfirmationOpen(true);
  };

  const confirmDelete = async () => {
    if (!id) return;

    try {
      setIsDeleting(true);
      await deleteJobseeker(id);
      setIsDeleteConfirmationOpen(false);
      navigate("/jobseeker-management", {
        state: { message: t("jobSeekerProfile.profileDeleted") },
      });
    } catch (err) {
      console.error("Error deleting profile:", err);
      setUpdateStatus(
        err instanceof Error ? err.message : t("messages.failedToDeleteProfile")
      );
      setTimeout(() => setUpdateStatus(null), 3000);
      setIsDeleting(false);
    }
  };

  const handleActivateProfile = async () => {
    if (!id) return;
    try {
      setIsActivating(true);
      await activateJobseeker(id);
      setUpdateStatus(t("messages.profileActivated"));

      // Update local state instead of refetching
      setProfile((prev) => (prev ? { ...prev, isInactive: false } : prev));

      setTimeout(() => setUpdateStatus(null), 3000);
    } catch (err) {
      console.error("Error activating profile:", err);
      setUpdateStatus(
        err instanceof Error
          ? err.message
          : t("messages.failedToActivateProfile")
      );
      setTimeout(() => setUpdateStatus(null), 3000);
    } finally {
      setIsActivating(false);
    }
  };

  const openStatusModal = () => {
    // Set the current status from profile
    setSelectedStatus(
      (profile?.verificationStatus as "pending" | "verified" | "rejected") ||
        "pending"
    );

    // If profile is rejected, prefill the rejection reason from profile data
    if (
      profile?.verificationStatus === "rejected" &&
      profile?.rejectionReason
    ) {
      setRejectionReason(profile.rejectionReason);
    } else {
      // Otherwise clear the rejection reason
      setRejectionReason("");
    }

    // Clear any error message
    setRejectionReasonError(null);

    setIsStatusModalOpen(true);
  };

  const handleUpdateStatusFromModal = () => {
    // If status is rejected and no reason is provided, show error but don't close the modal
    if (selectedStatus === "rejected" && !rejectionReason.trim()) {
      setRejectionReasonError(t("messages.rejectionReasonRequired"));
      return;
    }

    // Clear any error before proceeding
    setRejectionReasonError(null);

    // Only proceed with status update and close modal if validation passes
    handleStatusUpdate(selectedStatus);
    setIsStatusModalOpen(false);
  };

  const toggleNotes = (docId?: string) => {
    if (!docId) return;

    setExpandedNotesIds((prevIds) => {
      const newIds = new Set(prevIds);
      if (newIds.has(docId)) {
        newIds.delete(docId);
      } else {
        newIds.add(docId);
      }
      return newIds;
    });
  };

  return {
    handleEditProfile,
    confirmEdit,
    handleDeleteProfile,
    confirmDelete,
    handleActivateProfile,
    openStatusModal,
    handleUpdateStatusFromModal,
    toggleNotes,
  };
}
