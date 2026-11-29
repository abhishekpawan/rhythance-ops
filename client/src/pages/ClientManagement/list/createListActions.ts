import { ClientData, deleteClient } from "../../../services/api/client";
import type { useClientListHooks } from "./useClientListHooks";
import type { useClientListState } from "./useClientListState";
import type { createListFilters } from "./createListFilters";

export function createListActions(
  ctx: ReturnType<typeof useClientListHooks> &
    ReturnType<typeof useClientListState> &
    ReturnType<typeof createListFilters>
) {
  const {
    clientToDelete,
    clientToEdit,
    clients,
    getFieldValue,
    navigate,
    setClientToDelete,
    setClientToEdit,
    setClients,
    setDeleteError,
    setIsDeleteModalOpen,
    setIsDeleting,
    setIsEditModalOpen,
    setMessage,
    t,
  } = ctx;
  // Event handlers
  const handleCreateClient = () => {
    navigate("/client-management/create");
  };

  const handleViewDrafts = () => {
    navigate("/client-management/drafts");
  };

  const handleViewClient = (id: string) => {
    navigate(`/client-management/view/${id}`);
  };

  const handleEditClick = (client: ClientData) => {
    setClientToEdit(client);
    setIsEditModalOpen(true);
  };

  const handleConfirmEdit = () => {
    if (clientToEdit?.id) {
      navigate(`/client-management/edit/${clientToEdit.id}`);
    }
    setIsEditModalOpen(false);
    setClientToEdit(null);
  };

  const handleCancelEdit = () => {
    setIsEditModalOpen(false);
    setClientToEdit(null);
  };

  const handleDeleteClick = (client: ClientData) => {
    setClientToDelete(client);
    setIsDeleteModalOpen(true);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!clientToDelete?.id) return;

    try {
      setIsDeleting(true);
      setDeleteError(null);

      await deleteClient(clientToDelete.id as string);

      setClients(clients.filter((c) => c.id !== clientToDelete.id));
      setMessage(
        t("clientManagement.list.messages.deleted", {
          name: getFieldValue(clientToDelete, "companyName"),
        })
      );

      setTimeout(() => {
        setMessage(null);
      }, 3000);
      setIsDeleteModalOpen(false);
      setClientToDelete(null);
      setDeleteError(null);
    } catch (err) {
      console.error("Error deleting client:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("clientManagement.list.messages.deleteFailed");
      setDeleteError(errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelDelete = () => {
    setIsDeleteModalOpen(false);
    setClientToDelete(null);
    setDeleteError(null);
  };

  return {
    handleCreateClient,
    handleViewDrafts,
    handleViewClient,
    handleEditClick,
    handleConfirmEdit,
    handleCancelEdit,
    handleDeleteClick,
    handleConfirmDelete,
    handleCancelDelete,
  };
}
