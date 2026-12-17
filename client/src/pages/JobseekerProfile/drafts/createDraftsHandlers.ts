import { deleteJobseekerDraft } from "../../../services/api/jobseeker";
import { JobseekerDraft } from "./draftsTypes";
import type { useDraftsState } from "./useDraftsState";

export function createDraftsHandlers(ctx: ReturnType<typeof useDraftsState>) {
  const {
    draftToDelete,
    language,
    navigate,
    pagination,
    setCreatedDateFilter,
    setCreatorFilter,
    setDateFilter,
    setDraftToDelete,
    setDrafts,
    setEmailFilter,
    setError,
    setPagination,
    setSearchTerm,
    setShowDeleteConfirmation,
    setSuccess,
    setUpdaterFilter,
    t,
  } = ctx;
  const handleNavigateBack = () => {
    navigate("/jobseeker-management");
  };

  const handleEditDraft = (id: string) => {
    navigate(`/jobseekers/drafts/edit/${id}`);
  };

  const confirmDeleteDraft = (id: string) => {
    setDraftToDelete(id);
    setShowDeleteConfirmation(true);
  };

  const handleDeleteDraft = async () => {
    if (!draftToDelete) return;

    try {
      await deleteJobseekerDraft(draftToDelete);

      // Remove deleted draft from state
      setDrafts((prevDrafts) =>
        prevDrafts.filter((draft) => draft.id !== draftToDelete)
      );

      setSuccess(t("jobseekerDrafts.draftDeletedSuccess"));

      // Auto-hide message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      console.error("Error deleting draft:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("jobseekerDrafts.failedToDeleteDraft");
      setError(errorMessage);

      // Auto-hide error after 3 seconds
      setTimeout(() => {
        setError(null);
      }, 3000);
    } finally {
      setDraftToDelete(null);
      setShowDeleteConfirmation(false);
    }
  };

  // Format date for display
  // (in Canada Eastern Time and the page's language, like the other timestamps; French uses fr-CA and the 24-hour clock)
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString(language === "fr" ? "fr-CA" : "en-CA", {
      timeZone: "America/Toronto",
    });
  };

  // Helper function to get email display
  const getEmailDisplay = (draft: JobseekerDraft): string => {
    // Use the email field from the draft if available
    if (draft.email) {
      return draft.email;
    }

    return t("jobseekerDrafts.noEmail");
  };

  // Helper to format user information
  const formatUserInfo = (
    details: { name: string; email?: string } | null | undefined
  ): string => {
    if (!details) return t("jobseekerDrafts.unknown");

    if (details.name && details.email) {
      return `${details.name} (${details.email})`;
    } else if (details.name) {
      return details.name;
    } else if (details.email) {
      return details.email;
    }
    return t("jobseekerDrafts.unknown");
  };

  const resetFilters = () => {
    setSearchTerm("");
    setEmailFilter("");
    setCreatorFilter("");
    setUpdaterFilter("");
    setDateFilter("");
    setCreatedDateFilter("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const handlePreviousPage = () => {
    if (pagination.hasPrevPage) {
      setPagination((prev) => ({ ...prev, page: prev.page - 1 }));
    }
  };

  const handleNextPage = () => {
    if (pagination.hasNextPage) {
      setPagination((prev) => ({ ...prev, page: prev.page + 1 }));
    }
  };

  return {
    handleNavigateBack,
    handleEditDraft,
    confirmDeleteDraft,
    handleDeleteDraft,
    formatDate,
    getEmailDisplay,
    formatUserInfo,
    resetFilters,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
  };
}
