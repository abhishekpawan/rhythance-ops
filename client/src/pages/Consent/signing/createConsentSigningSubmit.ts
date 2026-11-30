import { submitConsent } from "../../../services/api/consent";
import type { useConsentSigningState } from "./useConsentSigningState";

export function createConsentSigningSubmit(
  ctx: ReturnType<typeof useConsentSigningState>
) {
  const {
    consentData,
    consentedName,
    setConsentData,
    setError,
    setIsSubmitted,
    setSubmitting,
    t,
    token,
  } = ctx;
  // Submit consent
  const handleSubmitConsent = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token || !consentedName.trim()) {
      setError(t("consent.nameRequired"));
      return;
    }

    if (consentedName.trim().length < 2) {
      setError(t("consent.nameInvalid"));
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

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
        setError(t("consent.submitFailed"));
      }
    } catch (err) {
      console.error("Error submitting consent:", err);
      if (
        err instanceof Error &&
        err.message.includes("already been provided")
      ) {
        setError(t("consent.alreadyProvided"));
        // Reload the page to show the completion state
        window.location.reload();
      } else {
        setError(
          err instanceof Error ? err.message : t("consent.submitFailed")
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return { handleSubmitConsent };
}
