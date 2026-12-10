import { getClient } from "../../../services/api/client";
import { DropdownOption } from "../../../components/CustomDropdown";
import {
  generatePositionCode,
  savePositionDraft,
  updatePosition,
  PositionData,
  createPosition,
  deletePositionDraft,
} from "../../../services/api/position";
import { PositionFormData } from "../positionCreateSchema";
import {
  DEFAULT_POSITION_PAYMENT_METHOD,
  DEFAULT_POSITION_TERMS,
} from "./positionCreateDefaults";
import { MouseEvent } from "react";
import type { usePositionCreateState } from "./usePositionCreateState";
import type { usePositionCreateProps } from "./usePositionCreateProps";
import type { usePositionCreateForm } from "./usePositionCreateForm";

export function createPositionCreateHandlers(
  ctx: ReturnType<typeof usePositionCreateState> &
    ReturnType<typeof usePositionCreateProps> &
    ReturnType<typeof usePositionCreateForm>
) {
  const {
    draftId,
    hasUnsavedChanges,
    isEditDraftMode,
    isEditMode,
    isSubcategory,
    methods,
    navigate,
    positionId,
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
  function navigateBack() {
    navigate(
      isEditDraftMode ? "/position-management/drafts" : "/position-management"
    );
  }

  async function fetchClientDetails(clientId: string) {
    try {
      const client = await getClient(clientId);
      methods.setValue("clientManager", client.clientManager || "");
      methods.setValue("salesManager", client.salesPerson || "");
      methods.setValue("streetAddress", client.streetAddress1 || "");
      methods.setValue("city", client.city1 || "");
      methods.setValue("province", client.province1 || "");
      methods.setValue("postalCode", client.postalCode1 || "");
    } catch (err) {
      console.error("Error fetching client details:", err);
    }
  }

  async function handleClientSelect(option: DropdownOption | DropdownOption[]) {
    if (Array.isArray(option)) return;
    const clientId = option.value as string;
    methods.setValue("client", clientId);
    fetchClientDetails(clientId);
    try {
      const result = await generatePositionCode(clientId);
      console.log("Generated position code:", result);
      const currentPositionCode = methods.getValues("positionCode");
      if (!isEditMode || !currentPositionCode) {
        methods.setValue("positionCode", result.positionCode);
      }
    } catch (err) {
      console.error("Error generating position code:", err);
    }
  }

  function handleTitleSelect(option: DropdownOption | DropdownOption[]) {
    if (Array.isArray(option)) return;
    methods.setValue("title", option.value as string);
  }

  async function handleSaveDraft() {
    const formData = methods.getValues();
    if (!formData.client) {
      setError(t("positionCreate.errors.clientRequired"));
      setTimeout(() => setError(null), 3000);
      return;
    }
    if (formData.startDate && formData.endDate) {
      const startDate = new Date(formData.startDate);
      const endDate = new Date(formData.endDate);
      if (endDate <= startDate) {
        setError(t("positionCreate.errors.endDateAfterStart"));
        setTimeout(() => setError(null), 3000);
        return;
      }
    }
    setSaving(true);
    try {
      const response = await savePositionDraft({
        ...formData,
        id: draftId || undefined,
        isDraft: true,
      });
      if (response && response.draft) {
        setDraftId((response.draft.id as string) || null);
        setLastSaved(response.lastUpdated || new Date().toISOString());
        setHasUnsavedChanges(false);
        setSuccess(t("positionCreate.messages.draftSaved"));
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      console.error("Error saving draft:", err);
      setError(
        err instanceof Error
          ? err.message
          : t("positionCreate.errors.failedToSaveDraft")
      );
      setTimeout(() => setError(null), 3000);
    } finally {
      setSaving(false);
    }
  }

  async function handleFormSubmit(data: PositionFormData) {
    if (data.startDate && data.endDate) {
      const startDate = new Date(data.startDate);
      const endDate = new Date(data.endDate);
      if (endDate <= startDate) {
        setError(t("positionCreate.errors.endDateAfterStart"));
        setTimeout(() => setError(null), 3000);
        return;
      }
    }
    setLoading(true);
    try {
      const subcategoryPositionPayload = data.isSubcategoryForm
        ? (data.subcategoryPosition || [])
            .map((value) => String(value).trim())
            .filter(Boolean)
        : undefined;
      const dataToSubmit = {
        ...data,
        preferredPaymentMethod:
          data.preferredPaymentMethod || DEFAULT_POSITION_PAYMENT_METHOD,
        terms: data.terms || DEFAULT_POSITION_TERMS,
        isSubcategory: data.isSubcategoryForm,
        subcategoryPosition: subcategoryPositionPayload,
        subcategoryPositionDetails: data.isSubcategoryForm
          ? data.subcategoryPositionDetails
          : undefined,
      };
      if ("clientName" in dataToSubmit) {
        delete (dataToSubmit as Record<string, unknown>).clientName;
      }
      if (isEditMode && positionId) {
        await updatePosition(
          positionId,
          dataToSubmit as unknown as PositionData
        );
        setSuccess(t("positionCreate.messages.positionUpdated"));
      } else {
        await createPosition(dataToSubmit as unknown as PositionData);
        if (isEditDraftMode && draftId) {
          await deletePositionDraft(draftId);
        }
        setSuccess(t("positionCreate.messages.positionCreated"));
      }
      setTimeout(() => {
        setSuccess(null);
        navigateBack();
      }, 1000);
    } catch (err) {
      console.error("Error creating/updating position:", err);
      setError(
        err instanceof Error
          ? err.message
          : t("positionCreate.errors.failedToCreateUpdatePosition")
      );
      setTimeout(() => setError(null), 3000);
    } finally {
      setLoading(false);
    }
  }

  function scrollToFirstFormError() {
    window.setTimeout(() => {
      const errorElement =
        document.querySelector(".client-form .form-error") ||
        document.querySelector(".error-message");
      errorElement?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  }

  function handleFormInvalid() {
    scrollToFirstFormError();
  }

  function handleCreateClick(event: MouseEvent<HTMLButtonElement>) {
    const selectedSubcategoryTypes =
      methods.getValues("subcategoryPosition") || [];
    const isMissingSubcategoryType =
      isSubcategory &&
      selectedSubcategoryTypes
        .map((value) => String(value).trim())
        .filter(Boolean).length === 0;

    if (!isMissingSubcategoryType) return;

    event.preventDefault();
    methods.setError("subcategoryPosition", {
      type: "manual",
      message: t("positionCreate.errors.subcategoryPositionRequired"),
    });
    scrollToFirstFormError();
  }

  function handleCancel() {
    if (hasUnsavedChanges && !isEditMode) {
      setShowExitConfirmation(true);
    } else {
      navigateBack();
    }
  }

  return {
    navigateBack,
    fetchClientDetails,
    handleClientSelect,
    handleTitleSelect,
    handleSaveDraft,
    handleFormSubmit,
    scrollToFirstFormError,
    handleFormInvalid,
    handleCreateClick,
    handleCancel,
  };
}
