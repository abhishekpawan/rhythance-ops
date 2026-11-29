import {
  saveClientDraft,
  updateClient,
  ClientData,
  createClient,
  deleteClientDraft,
} from "../../../services/api/client";
import { ClientFormData } from "./clientFormSchema";
import type { useClientCreateState } from "./useClientCreateState";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { ClientCreateProps } from "./clientCreateProps";
import type { FormT } from "./translateFormMessage";

export function createClientHandlers(
  ctx: Required<ClientCreateProps> &
    ReturnType<typeof useClientCreateState> &
    ReturnType<typeof useClientCreateForm> & { t: FormT }
) {
  const {
    clientId,
    draftId,
    hasUnsavedChanges,
    id,
    isEditDraftMode,
    isEditMode,
    methods,
    navigate,
    nulls,
    setDraftId,
    setError,
    setHasUnsavedChanges,
    setLastSaved,
    setLoading,
    setSaving,
    setShowExitConfirmation,
    setSuccess,
    t,
  } = ctx;
  const handleSaveDraft = async () => {
    if (!hasUnsavedChanges || isEditMode) return;

    setSaving(true);
    try {
      const formData = methods.getValues();

      // Prepare draft data with ID if available
      const draftData = {
        ...nulls.restore(formData),
        id: draftId || (isEditDraftMode ? id : undefined),
        isDraft: true,
      };

      // Use the updated saveClientDraft function that now handles both new drafts and updates
      const { draft, lastUpdated } = await saveClientDraft(draftData);

      if (draft) {
        setDraftId(draft.id as string);
        setLastSaved(lastUpdated);
        setHasUnsavedChanges(false);
        setSuccess(t("clientForm.messages.draftSaved"));
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err: unknown) {
      console.error("Error saving draft:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("clientForm.messages.draftSaveFailed");
      setError(errorMessage);
      setTimeout(() => setError(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleFormSubmit = async (data: ClientFormData) => {
    setLoading(true);
    try {
      if (isEditMode && (clientId || id)) {
        // Update existing client
        const clientIdToUse = clientId || id;
        await updateClient(clientIdToUse, nulls.restore(data) as ClientData);
        setSuccess(t("clientForm.messages.clientUpdated"));

        // Navigate back to client management after short delay
        setTimeout(() => {
          navigate("/client-management", {
            state: { message: t("clientForm.messages.clientUpdated") },
          });
        }, 2000);
      } else {
        // Create new client
        await createClient(nulls.restore(data) as ClientData);
        setSuccess(t("clientForm.messages.clientCreated"));
        setHasUnsavedChanges(false);

        // If we were editing a draft, delete it after successful submission
        if (isEditDraftMode && (draftId || id)) {
          try {
            const draftIdToDelete = draftId || id;
            await deleteClientDraft(draftIdToDelete);
          } catch (err) {
            console.error("Error deleting draft after client creation:", err);
            // Don't return error to user since client was created successfully
          }
        }

        // Navigate back to client management after short delay
        setTimeout(() => {
          navigate("/client-management", {
            state: { message: t("clientForm.messages.clientCreated") },
          });
        }, 2000);
      }
    } catch (err: unknown) {
      console.error("Error processing client:", err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("clientForm.messages.clientProcessFailed");
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (hasUnsavedChanges && !isEditMode) {
      setShowExitConfirmation(true);
    } else {
      navigateBack();
    }
  };

  const navigateBack = () => {
    if (isEditDraftMode) {
      navigate("/client-management/drafts");
    } else {
      navigate("/client-management");
    }
  };

  return { handleSaveDraft, handleFormSubmit, handleCancel, navigateBack };
}
