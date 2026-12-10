import { deletePositionDraft } from "../../../services/api/position";
import { formatDateTimeCanada } from "../../../utils/dateUtils";
import type { usePositionDraftsState } from "./usePositionDraftsState";

export function createPositionDraftsHandlers(
  ctx: ReturnType<typeof usePositionDraftsState>
) {
  const {
    draftToDelete,
    navigate,
    pagination,
    setClientFilter,
    setCreatedDateFilter,
    setCreatorFilter,
    setDateFilter,
    setDraftToDelete,
    setDrafts,
    setError,
    setPagination,
    setPositionCodeFilter,
    setPositionIdFilter,
    setSearchTerm,
    setShowDeleteConfirmation,
    setStartDateFilter,
    setSuccess,
    setTitleFilter,
    setUpdaterFilter,
    t,
  } = ctx;
  const handleNavigateBack = () => {
    navigate("/position-management");
  };

  const handleEditDraft = (id: string) => {
    navigate(`/position-management/drafts/edit/${id}`);
  };

  const confirmDeleteDraft = (id: string) => {
    setDraftToDelete(id);
    setShowDeleteConfirmation(true);
  };

  const handleDeleteDraft = async () => {
    if (!draftToDelete) return;

    try {
      await deletePositionDraft(draftToDelete);

      // Remove deleted draft from state
      setDrafts((prevDrafts) =>
        prevDrafts.filter((draft) => draft.id !== draftToDelete)
      );

      setSuccess(t("positionDrafts.messages.draftDeletedSuccess"));

      // Auto-hide message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      console.error("Error deleting draft:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Failed to delete draft";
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
  const formatDate = (dateString: string) => {
    return formatDateTimeCanada(dateString);
  };

  // Helper to format user information
  const formatUserInfo = (
    details: { name: string; email?: string } | null | undefined
  ): string => {
    if (!details) return "Unknown";

    if (details.name && details.email) {
      return `${details.name} (${details.email})`;
    } else if (details.name) {
      return details.name;
    } else if (details.email) {
      return details.email;
    }
    return "Unknown";
  };

  const resetFilters = () => {
    setSearchTerm("");
    setTitleFilter("");
    setClientFilter("");
    setPositionIdFilter("");
    setPositionCodeFilter("");
    setCreatorFilter("");
    setUpdaterFilter("");
    setDateFilter("");
    setCreatedDateFilter("");
    setStartDateFilter("");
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
    formatUserInfo,
    resetFilters,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
  };
}
