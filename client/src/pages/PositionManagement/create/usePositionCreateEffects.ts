import { useEffect } from "react";
import {
  getPosition,
  getPositionDraftById,
  generatePositionCode,
  SubcategoryPositionDetailRow,
} from "../../../services/api/position";
import {
  convertPositionToFormData,
  readIsSubcategory,
  defaultSubcategoryDetailRow,
} from "../positionCreateUtils";
import type { usePositionCreateForm } from "./usePositionCreateForm";
import type { usePositionCreateState } from "./usePositionCreateState";
import type { usePositionCreateProps } from "./usePositionCreateProps";
import type { createPositionCreateHandlers } from "./createPositionCreateHandlers";

export function usePositionCreateEffects(
  ctx: ReturnType<typeof usePositionCreateForm> &
    ReturnType<typeof usePositionCreateState> &
    ReturnType<typeof usePositionCreateProps> &
    ReturnType<typeof createPositionCreateHandlers>
) {
  const {
    clients,
    handleSaveDraft,
    hasUnsavedChanges,
    id,
    isDirty,
    isEditDraftMode,
    isEditMode,
    isSubcategory,
    methods,
    replaceSubcategoryDetails,
    reset,
    setDraftId,
    setError,
    setHasUnsavedChanges,
    setIsSubcategory,
    setLastSaved,
    setLoading,
    setMinEndDate,
    setPageTitle,
    setPositionId,
    t,
    watch,
    watchedSubcategoryDetails,
    watchedSubcategoryPosition,
  } = ctx;
  // The watched values are variables, so the dependency lists below can be read by the linter. `watch()` hands back a new
  // object on every render, so this effect and the autosave one run on every render, as they always did.
  const formValues = watch();
  const startDateValue = watch("startDate");
  const overtimeEnabled = watch("overtimeEnabled");

  useEffect(() => {
    if (isDirty) setHasUnsavedChanges(true);
  }, [formValues, isDirty, setHasUnsavedChanges]);

  useEffect(() => {
    if ((isEditMode || isEditDraftMode) && clients.length > 0) {
      const currentClientValue = methods.getValues("client");
      if (
        currentClientValue &&
        clients.some((client) => client.id === currentClientValue)
      ) {
        methods.setValue("client", currentClientValue);
      }
    }
  }, [clients, isEditMode, isEditDraftMode, methods]);

  useEffect(() => {
    if (isEditMode) {
      setPageTitle(
        isSubcategory
          ? t("positionCreate.editPositionSubcategory")
          : t("positionCreate.editPosition")
      );
    } else if (isEditDraftMode) {
      setPageTitle(t("positionCreate.editPositionDraft"));
    } else {
      setPageTitle(
        isSubcategory
          ? t("positionCreate.createPositionSubcategory")
          : t("positionCreate.createPosition")
      );
    }
  }, [isEditMode, isEditDraftMode, isSubcategory, setPageTitle, t]);

  useEffect(() => {
    if (!isEditMode || !id) return;
    const loadPosition = async () => {
      setLoading(true);
      try {
        const position = await getPosition(id);
        if (position) {
          const formattedPosition = convertPositionToFormData(position);
          setPositionId(id);
          reset(formattedPosition);
          setIsSubcategory(readIsSubcategory(formattedPosition));
          setHasUnsavedChanges(false);
        }
      } catch (err) {
        console.error("Error loading position:", err);
        setError(
          err instanceof Error
            ? err.message
            : t("positionCreate.errors.errorLoadingPosition")
        );
        setTimeout(() => setError(null), 3000);
      } finally {
        setLoading(false);
      }
    };
    loadPosition();
  }, [
    id,
    isEditMode,
    reset,
    setError,
    setHasUnsavedChanges,
    setIsSubcategory,
    setLoading,
    setPositionId,
    t,
  ]);

  useEffect(() => {
    if (!isEditDraftMode || !id) return;
    const loadDraft = async () => {
      setLoading(true);
      try {
        const { draft, lastUpdated } = await getPositionDraftById(id);
        if (draft) {
          const formattedDraft = convertPositionToFormData(draft);
          setDraftId(draft.id as string);
          setLastSaved(lastUpdated);
          reset(formattedDraft);
          setIsSubcategory(readIsSubcategory(formattedDraft));
          if (formattedDraft.client) {
            try {
              const result = await generatePositionCode(formattedDraft.client);
              methods.setValue("positionCode", result.positionCode);
              setHasUnsavedChanges(true);
            } catch (err) {
              console.error("Error regenerating position code for draft:", err);
            }
          }
        }
      } catch (err) {
        console.error("Error loading draft:", err);
        setError(
          err instanceof Error
            ? err.message
            : t("positionCreate.errors.errorLoadingDraft")
        );
        setTimeout(() => setError(null), 3000);
      } finally {
        setLoading(false);
      }
    };
    loadDraft();
  }, [
    id,
    isEditDraftMode,
    methods,
    reset,
    setDraftId,
    setError,
    setHasUnsavedChanges,
    setIsSubcategory,
    setLastSaved,
    setLoading,
    t,
  ]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        event.preventDefault();
        event.returnValue = "";
        return "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    let saveDraftInterval: ReturnType<typeof setInterval>;
    if (hasUnsavedChanges && !isEditMode) {
      saveDraftInterval = setInterval(() => {
        handleSaveDraft();
      }, 60000);
    }
    return () => {
      if (saveDraftInterval) clearInterval(saveDraftInterval);
    };
  }, [handleSaveDraft, hasUnsavedChanges, isEditMode, formValues]);

  useEffect(() => {
    setMinEndDate(startDateValue || "");
  }, [setMinEndDate, startDateValue]);

  useEffect(() => {
    if (isSubcategory) methods.setValue("showOnJobPortal", false);
  }, [isSubcategory, methods]);

  useEffect(() => {
    methods.setValue("isSubcategoryForm", isSubcategory);
  }, [isSubcategory, methods]);

  useEffect(() => {
    if (!isSubcategory) return;
    const labels = (watchedSubcategoryPosition || [])
      .map((value) => String(value).trim())
      .filter(Boolean);
    const prev = methods.getValues("subcategoryPositionDetails") || [];
    const map = new Map(
      prev.map((row) => [String(row.subcategoryPosition).trim(), row])
    );
    const next: SubcategoryPositionDetailRow[] = labels.map((label) => {
      const existing = map.get(label);
      return existing ?? defaultSubcategoryDetailRow(label);
    });
    replaceSubcategoryDetails(next);
  }, [
    isSubcategory,
    watchedSubcategoryPosition,
    methods,
    replaceSubcategoryDetails,
  ]);

  useEffect(() => {
    if (!isSubcategory) return;
    const first = (watchedSubcategoryDetails || [])[0];
    if (!first) return;
    methods.setValue("payrateType", first.payrateType);
    methods.setValue("numberOfPositions", first.numberOfPositions);
    methods.setValue("regularPayRate", first.regularPayRate);
    methods.setValue("premiumPayRate", first.premiumPayRate ?? "");
    methods.setValue("markup", first.markup ?? "");
    methods.setValue("billRate", first.billRate);
  }, [isSubcategory, watchedSubcategoryDetails, methods]);

  useEffect(() => {
    if (!overtimeEnabled) {
      methods.setValue("overtimeHours", "");
      methods.setValue("overtimeBillRate", "");
      methods.setValue("overtimePayRate", "");
      methods.clearErrors([
        "overtimeHours",
        "overtimeBillRate",
        "overtimePayRate",
      ]);
    }
  }, [overtimeEnabled, methods]);

  return {};
}
