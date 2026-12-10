import { deletePosition } from "../../../services/api/position";
import { formatCalendarDate } from "../../../utils/dateUtils";
import type { usePositionManagementState } from "./usePositionManagementState";
import type { usePositionManagementFetch } from "./usePositionManagementFetch";

export function createPositionManagementHandlers(
  ctx: ReturnType<typeof usePositionManagementState> &
    ReturnType<typeof usePositionManagementFetch>
) {
  const {
    fetchPositions,
    navigate,
    pagination,
    positionToDelete,
    setClientFilter,
    setDateFilter,
    setDeleteError,
    setEmploymentTermFilter,
    setEmploymentTypeFilter,
    setExperienceFilter,
    setIsDeleting,
    setLocationFilter,
    setMessage,
    setPagination,
    setPositionCategoryFilter,
    setPositionIdFilter,
    setPositionNumberFilter,
    setPositionToDelete,
    setPositionToEdit,
    setSearchTerm,
    setShowDeleteConfirmation,
    setShowEditConfirmation,
    setShowOnPortalFilter,
    setTitleFilter,
    t,
  } = ctx;
  const handleCreatePosition = () => {
    navigate("/position-management/create");
  };

  const handleViewDrafts = () => {
    navigate("/position-management/drafts");
  };

  const handleViewPosition = (id: string) => {
    navigate(`/position-management/view/${id}`);
  };

  const confirmEditPosition = (id: string) => {
    setPositionToEdit(id);
    setShowEditConfirmation(true);
  };

  const confirmDeletePosition = (id: string) => {
    setPositionToDelete(id);
    setShowDeleteConfirmation(true);
    setDeleteError(null);
  };

  const handleDeletePosition = async () => {
    if (!positionToDelete) return;

    try {
      setIsDeleting(true);
      setDeleteError(null);

      await deletePosition(positionToDelete);

      // Refresh the positions list
      await fetchPositions();

      setMessage(t("positionManagement.messages.positionDeleted"));

      // Auto-hide message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (err) {
      console.error("Error deleting position:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("positionManagement.messages.failedToDeletePosition");
      setDeleteError(errorMessage);
    } finally {
      setIsDeleting(false);
      setPositionToDelete(null);
      setShowDeleteConfirmation(false);
    }
  };

  // Helper to reset all filters
  const resetFilters = () => {
    setPositionIdFilter("");
    setPositionNumberFilter("");
    setTitleFilter("");
    setClientFilter("");
    setLocationFilter("");
    setEmploymentTermFilter("all");
    setEmploymentTypeFilter("all");
    setPositionCategoryFilter("all");
    setExperienceFilter("all");
    setShowOnPortalFilter("all");
    setDateFilter("");
    setSearchTerm("");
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

  // Format date for display
  const formatDate = (dateString: string | undefined) => {
    return formatCalendarDate(dateString, "short", t("positionManagement.nA"));
  };

  return {
    handleCreatePosition,
    handleViewDrafts,
    handleViewPosition,
    confirmEditPosition,
    confirmDeletePosition,
    handleDeletePosition,
    resetFilters,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
    formatDate,
  };
}
