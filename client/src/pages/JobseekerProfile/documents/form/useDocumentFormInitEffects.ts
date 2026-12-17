import { useEffect, useRef, useCallback } from "react";
import { DocumentItemData } from "../documentTypes";
import {
  normalizeDocumentsForForm,
  areDocumentsEquivalent,
} from "../documentHelpers";
import type { useDocumentFormState } from "./useDocumentFormState";

export function useDocumentFormInitEffects(
  ctx: ReturnType<typeof useDocumentFormState>
) {
  const {
    fields,
    getValues,
    isEditMode,
    isSubmitted,
    lightRules,
    mandatoryDocsInitialized,
    replace,
    requiresWorkPermit,
    setForceShowErrors,
    setMandatoryDocsInitialized,
    submitCount,
    trigger,
    userInteracted,
  } = ctx;
  useEffect(() => {
    const currentDocuments = (getValues("documents") ||
      []) as DocumentItemData[];
    const normalizedDocuments = normalizeDocumentsForForm(
      currentDocuments,
      requiresWorkPermit,
      lightRules
    );

    if (!areDocumentsEquivalent(currentDocuments, normalizedDocuments)) {
      replace(normalizedDocuments);

      if (
        mandatoryDocsInitialized ||
        userInteracted ||
        isSubmitted ||
        submitCount > 0
      ) {
        setTimeout(() => {
          trigger("documents");
        }, 100);
      }
    }

    if (!mandatoryDocsInitialized) {
      setMandatoryDocsInitialized(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    fields,
    getValues,
    mandatoryDocsInitialized,
    requiresWorkPermit,
    lightRules,
    replace,
    submitCount,
    isSubmitted,
    trigger,
    userInteracted,
  ]);

  // Add a specific effect to handle initial load in edit mode
  useEffect(() => {
    if (isEditMode) {
      // Forcefully disable validation triggering in edit mode
      setForceShowErrors(false);

      // Prevent any automatic validation for the first 2 seconds in edit mode
      const timer = setTimeout(() => {
        // Timer ended
      }, 2000);

      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode]);

  // Track if we're in the initial loading phase
  const initialLoading = useRef(true);

  // Reset initialLoading after timeout
  useEffect(() => {
    const timer = setTimeout(() => {
      initialLoading.current = false;
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  // Override trigger function to prevent accidental validation in edit mode
  const safeTrigger = useCallback(
    (...args: Parameters<typeof trigger>) => {
      if (isEditMode && initialLoading.current) {
        return Promise.resolve(false);
      }

      // Also prevent validation if we just initialized mandatory documents and user hasn't interacted
      if (
        mandatoryDocsInitialized &&
        !userInteracted &&
        !isSubmitted &&
        submitCount === 0
      ) {
        return Promise.resolve(true); // Return true to avoid blocking form flow
      }

      return trigger(...args);
    },
    [
      trigger,
      isEditMode,
      initialLoading,
      mandatoryDocsInitialized,
      userInteracted,
      isSubmitted,
      submitCount,
    ]
  );

  return { initialLoading, safeTrigger };
}
