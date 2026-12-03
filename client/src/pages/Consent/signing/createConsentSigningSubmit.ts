import { submitConsent } from "../../../services/api/consent";
import {
  CONSENT_ALREADY_PROVIDED,
  consentSigningMessage,
  serverMessageOf,
} from "./createConsentSigningErrors";
import type { useConsentSigningState } from "./useConsentSigningState";

export function createConsentSigningSubmit(
  ctx: ReturnType<typeof useConsentSigningState>
) {
  const {
    consentData,
    consentedName,
    setConsentData,
    setIsSubmitted,
    setSubmitError,
    setSubmitting,
    t,
    token,
  } = ctx;
  // Submit consent
  const handleSubmitConsent = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token || !consentedName.trim()) {
      setSubmitError(t("consent.nameRequired"));
      return;
    }

    if (consentedName.trim().length < 2) {
      setSubmitError(t("consent.nameInvalid"));
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);

      const response = await submitConsent(token, consentedName.trim());

      if (response.success) {
        setIsSubmitted(true);
        // Update the local state to reflect completed status
        if (consentData) {
          setConsentData({
            ...consentData,
            status: "completed",
            completedAt: response.data.completedAt,
            consentedName: response.data.consentedName,
          });
        }
      } else {
        setSubmitError(t("consent.submitFailed"));
      }
    } catch (err) {
      console.error("Error submitting consent:", err);
      setSubmitError(consentSigningMessage(err, t, "consent.submitFailed"));
      if (serverMessageOf(err) === CONSENT_ALREADY_PROVIDED) {
        // Reload the page to show the completion state
        window.location.reload();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return { handleSubmitConsent };
}
