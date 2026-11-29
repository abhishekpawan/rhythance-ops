import { useEffect, useRef } from "react";
import { useLanguage } from "../../../contexts/language/language-provider";
import { getClient, getClientDraftById } from "../../../services/api/client";
import { prepareClientDataForForm } from "../clientFormData";
import { ClientFormData } from "./clientFormSchema";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { useClientCreateState } from "./useClientCreateState";
import type { createClientHandlers } from "./createClientHandlers";
import type { ClientCreateProps } from "./clientCreateProps";

export function useClientCreateEffects(
  ctx: Required<ClientCreateProps> &
    ReturnType<typeof useClientCreateForm> &
    ReturnType<typeof useClientCreateState> &
    ReturnType<typeof createClientHandlers>
) {
  const {
    handleSaveDraft,
    hasUnsavedChanges,
    id,
    isDirty,
    isEditDraftMode,
    isEditMode,
    nulls,
    reset,
    setClientId,
    setDraftId,
    setError,
    setHasUnsavedChanges,
    setLastSaved,
    setLoading,
    setPageTitle,
    watch,
  } = ctx;
  const { t } = useLanguage();
  // The load effects below must not run again when the language changes: they read the current `t` from here
  const tRef = useRef(t);
  tRef.current = t;
  // Watch for form changes
  useEffect(() => {
    if (isDirty) {
      setHasUnsavedChanges(true);
    }
  }, [watch(), isDirty, setHasUnsavedChanges]);

  // Set page title based on mode
  useEffect(() => {
    if (isEditMode) {
      setPageTitle(t("clientForm.titles.editClient"));
    } else if (isEditDraftMode) {
      setPageTitle(t("clientForm.titles.editClientDraft"));
    } else {
      setPageTitle(t("clientForm.titles.createClient"));
    }
  }, [isEditMode, isEditDraftMode, setPageTitle, t]);

  // Load client data if in edit mode
  useEffect(() => {
    if (isEditMode && id) {
      const loadClient = async () => {
        setLoading(true);
        try {
          const client = await getClient(id);

          if (client) {
            // Prepare client data for form (decode HTML entities, etc.)
            const formattedClient = prepareClientDataForForm(
              client
            ) as ClientFormData;
            nulls.remember(client);

            setClientId(id);

            // Reset form with client data
            reset(formattedClient);

            // Client is already saved, so form is not dirty
            setHasUnsavedChanges(false);
          }
        } catch (err) {
          console.error("Error loading client:", err);
          const errorMessage =
            err instanceof Error
              ? err.message
              : tRef.current("clientForm.messages.clientLoadFailed");
          setError(errorMessage);
          setTimeout(() => setError(null), 3000);
        } finally {
          setLoading(false);
        }
      };

      loadClient();
    }
  }, [
    id,
    isEditMode,
    reset,
    setClientId,
    setError,
    setHasUnsavedChanges,
    setLoading,
  ]);

  // Load draft if in edit draft mode
  useEffect(() => {
    if (isEditDraftMode && id) {
      const loadDraft = async () => {
        setLoading(true);
        try {
          const { draft, lastUpdated } = await getClientDraftById(id);

          if (draft) {
            // Prepare draft data for form (decode HTML entities, etc.)
            const formattedDraft = prepareClientDataForForm(
              draft
            ) as ClientFormData;
            nulls.remember(draft);

            setDraftId(draft.id as string);
            setLastSaved(lastUpdated);

            // Reset form with draft data
            reset(formattedDraft);

            // Draft is already saved, so form is not dirty
            setHasUnsavedChanges(false);
          }
        } catch (err) {
          console.error("Error loading draft:", err);
          const errorMessage =
            err instanceof Error
              ? err.message
              : tRef.current("clientForm.messages.draftLoadFailed");
          setError(errorMessage);
          setTimeout(() => setError(null), 3000);
        } finally {
          setLoading(false);
        }
      };

      loadDraft();
    }
  }, [
    id,
    isEditDraftMode,
    reset,
    setDraftId,
    setError,
    setHasUnsavedChanges,
    setLastSaved,
    setLoading,
  ]);

  // Prevent accidental navigation
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
        return "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  // Save draft periodically (only if not in client edit mode)
  useEffect(() => {
    let saveDraftInterval: ReturnType<typeof setInterval>;

    if (hasUnsavedChanges && !isEditMode) {
      saveDraftInterval = setInterval(() => {
        handleSaveDraft();
      }, 60000); // Auto-save every minute
    }

    return () => {
      if (saveDraftInterval) clearInterval(saveDraftInterval);
    };
  }, [hasUnsavedChanges, isEditMode, watch()]);

  return {};
}
