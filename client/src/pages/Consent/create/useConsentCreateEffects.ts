import { useEffect } from "react";
import type { useConsentCreateState } from "./useConsentCreateState";
import type { useConsentDocumentsData } from "./useConsentDocumentsData";
import type { useConsentRecipientsFetch } from "./useConsentRecipientsFetch";

export function useConsentCreateEffects(
  ctx: ReturnType<typeof useConsentCreateState> &
    ReturnType<typeof useConsentDocumentsData> &
    ReturnType<typeof useConsentRecipientsFetch>
) {
  const {
    consentMode,
    currentStep,
    fetchExistingDocuments,
    fetchExistingTemplates,
    fetchRecipients,
    setAvailableRecipients,
    setRecipientSearch,
    setStep3Data,
    step1Data,
    user,
  } = ctx;
  // Fetch existing documents when user is available and on step 2
  useEffect(() => {
    if (currentStep !== 2) return;

    if (consentMode === "autofill") {
      fetchExistingTemplates();
      return;
    }

    if (user?.id) {
      fetchExistingDocuments();
    }
  }, [
    user?.id,
    currentStep,
    consentMode,
    fetchExistingDocuments,
    fetchExistingTemplates,
  ]);

  // Fetch recipients when on step 3
  useEffect(() => {
    if (step1Data.recipientType && currentStep === 3) {
      fetchRecipients();
    }
  }, [step1Data.recipientType, currentStep, fetchRecipients]);

  // Clear recipients when recipient type changes
  useEffect(() => {
    if (step1Data.recipientType) {
      // Clear selected recipients and available recipients when switching types
      setStep3Data({
        selectedRecipients: [],
      });
      setAvailableRecipients([]);
      setRecipientSearch("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [step1Data.recipientType]);

  return {};
}
