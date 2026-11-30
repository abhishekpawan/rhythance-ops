import { submitConsent } from "../../../services/api/consent";
import { supabase } from "../../../lib/supabaseClient";
import type { useOnboardingConsentState } from "./useOnboardingConsentState";

export function createOnboardingConsentSubmit(
  ctx: ReturnType<typeof useOnboardingConsentState>
) {
  const {
    consentData,
    consentedName,
    hasProfile,
    navigate,
    setConsentData,
    setError,
    setIsSubmitted,
    setSubmitting,
    t,
  } = ctx;
  // Submit consent
  const handleSubmitConsent = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!consentData?.token || !consentedName.trim()) {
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

      const response = await submitConsent(
        consentData.token,
        consentedName.trim()
      );

      if (response.success) {
        setIsSubmitted(true);
        setConsentData({
          ...consentData,
          status: "completed",
          completedAt: response.data.completedAt,
          consentedName: response.data.consentedName,
        });

        // Refresh auth session to pick up updated user_metadata
        await supabase.auth.refreshSession();

        // Short delay to let the auth state propagate, then navigate
        setTimeout(() => {
          navigate(hasProfile ? "/dashboard" : "/profile/create", {
            replace: true,
          });
        }, 1500);
      } else {
        setError(t("consent.submitFailed"));
      }
    } catch (err) {
      console.error("Error submitting onboarding consent:", err);
      if (
        err instanceof Error &&
        err.message.includes("already been provided")
      ) {
        // Already signed — refresh and redirect
        await supabase.auth.refreshSession();
        navigate(hasProfile ? "/dashboard" : "/profile/create", {
          replace: true,
        });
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
