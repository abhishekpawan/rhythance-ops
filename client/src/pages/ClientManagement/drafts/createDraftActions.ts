import { ClientData, deleteClientDraft } from "../../../services/api/client";
import type { useClientDraftsHooks } from "./useClientDraftsHooks";
import type { useClientDraftsState } from "./useClientDraftsState";

export function createDraftActions(
  ctx: ReturnType<typeof useClientDraftsHooks> &
    ReturnType<typeof useClientDraftsState>
) {
  const {
    draftToDelete,
    navigate,
    setDraftToDelete,
    setDrafts,
    setError,
    setIsDeleteModalOpen,
    setIsDeleting,
    setSuccessMessage,
  } = ctx;
  const handleEditDraft = (draft: ClientData) => {
    if (draft.id) {
      navigate(`/client-management/drafts/edit/${draft.id}`);
    } else {
      setError("Cannot edit draft: Missing ID");
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleDeleteDraft = async (draft: ClientData) => {
    setDraftToDelete(draft);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!draftToDelete?.id) return;

    try {
      setIsDeleting(true);
      await deleteClientDraft(draftToDelete.id);

      // Remove deleted draft from state
      setDrafts((prevDrafts) =>
        prevDrafts.filter((draft) => draft.id !== draftToDelete.id)
      );

      setSuccessMessage("Draft deleted successfully");

      // Auto-dismiss the success message after 3 seconds
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to delete draft";
      setError(errorMessage);

      // Auto-dismiss the error message after 3 seconds
      setTimeout(() => setError(null), 3000);
    } finally {
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
      setDraftToDelete(null);
    }
  };

  return { handleEditDraft, handleDeleteDraft, handleConfirmDelete };
}
