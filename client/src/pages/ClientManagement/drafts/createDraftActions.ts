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
    t,
  } = ctx;
  const handleEditDraft = (draft: ClientData) => {
    if (draft.id) {
      navigate(`/client-management/drafts/edit/${draft.id}`);
    } else {
      setError(t("clientManagement.drafts.messages.missingId"));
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

      setSuccessMessage(t("clientManagement.drafts.messages.deleted"));

      // Auto-dismiss the success message after 3 seconds
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("clientManagement.drafts.messages.deleteFailed");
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
