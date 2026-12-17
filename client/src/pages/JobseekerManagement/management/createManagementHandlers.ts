import { ExtendedJobSeekerProfile } from "./managementTypes";
import { deleteJobseeker } from "../../../services/api/jobseeker";
import type { useManagementState } from "./useManagementState";
import type { useManagementData } from "./useManagementData";

export function createManagementHandlers(
  ctx: ReturnType<typeof useManagementState> &
    ReturnType<typeof useManagementData>
) {
  const {
    fetchProfiles,
    navigate,
    pagination,
    profileToDelete,
    profileToEdit,
    setDateFilter,
    setDeleteError,
    setEmailFilter,
    setEmployeeIdFilter,
    setExperienceFilter,
    setIsDeleteModalOpen,
    setIsDeleting,
    setIsEditModalOpen,
    setLocationFilter,
    setMessage,
    setNameFilter,
    setPagination,
    setPhoneFilter,
    setProfileToDelete,
    setProfileToEdit,
    setSearchTerm,
    setStatusFilter,
    t,
  } = ctx;
  const handleCreateProfile = () => {
    navigate("/profile/create", { state: { isNewForm: true } });
  };

  const handleViewDrafts = () => {
    navigate("/jobseekers/drafts");
  };

  const handleViewProfile = (id: string) => {
    // Navigate to detailed view
    navigate(`/jobseekers/${id}`);
  };

  const handleEditClick = (profile: ExtendedJobSeekerProfile) => {
    setProfileToEdit(profile);
    setIsEditModalOpen(true);
  };

  const handleConfirmEdit = () => {
    if (!profileToEdit) return;

    // Navigate to edit page with the profile ID
    navigate(`/jobseekers/${profileToEdit.id}/edit`);
    setIsEditModalOpen(false);
    setProfileToEdit(null);
  };

  const handleCancelEdit = () => {
    setIsEditModalOpen(false);
    setProfileToEdit(null);
  };

  const handleDeleteClick = (profile: ExtendedJobSeekerProfile) => {
    setProfileToDelete(profile);
    setIsDeleteModalOpen(true);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!profileToDelete) return;

    try {
      setIsDeleting(true);
      setDeleteError(null);

      await deleteJobseeker(profileToDelete.id);

      // Refresh the profiles list
      await fetchProfiles();

      // Close the modal
      setIsDeleteModalOpen(false);
      setProfileToDelete(null);
      setMessage(t("jobSeekerProfile.profileDeleted"));
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("messages.failedToDeleteProfile");
      setDeleteError(errorMessage);
      console.error("Error deleting profile:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelDelete = () => {
    setIsDeleteModalOpen(false);
    setProfileToDelete(null);
    setDeleteError(null);
  };

  // Helper to reset all filters
  const resetFilters = () => {
    setSearchTerm("");
    setNameFilter("");
    setEmailFilter("");
    setPhoneFilter("");
    setLocationFilter("");
    setEmployeeIdFilter("");
    setExperienceFilter("all");
    setStatusFilter("all");
    setDateFilter("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Pagination handlers
  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const handlePreviousPage = () => {
    if (pagination.hasPrevPage) {
      handlePageChange(pagination.page - 1);
    }
  };

  const handleNextPage = () => {
    if (pagination.hasNextPage) {
      handlePageChange(pagination.page + 1);
    }
  };

  return {
    handleCreateProfile,
    handleViewDrafts,
    handleViewProfile,
    handleEditClick,
    handleConfirmEdit,
    handleCancelEdit,
    handleDeleteClick,
    handleConfirmDelete,
    handleCancelDelete,
    resetFilters,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
  };
}
