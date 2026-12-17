import { CompleteSignupFormData } from "../completeSignupSchema";
import {
  completeOnboardingAPI,
  authErrorMessage,
} from "../../../services/api/auth";
import type { useCompleteSignupState } from "./useCompleteSignupState";
import type { useCompleteSignupForm } from "./useCompleteSignupForm";

export function useCompleteSignupSubmit(
  ctx: ReturnType<typeof useCompleteSignupState> &
    ReturnType<typeof useCompleteSignupForm>
) {
  const {
    isPhoneVerified,
    isValidPhoneForCountry,
    loading,
    phoneAvailable,
    phoneValue,
    setError,
    setLoading,
    setMessage,
    t,
  } = ctx;
  const onSubmit = async (data: CompleteSignupFormData) => {
    // Validate phone number
    if (!phoneValue || !isValidPhoneForCountry(phoneValue)) {
      setError(t("completeSignup.pleaseEnterValidPhone"));
      return;
    }

    // Check if phone is available
    if (phoneAvailable === false) {
      setError(t("signup.validation.phoneRegistered"));
      return;
    }

    // Ensure phone verified via OTP
    if (!isPhoneVerified) {
      setError(t("signup.validation.verifyPhoneFirst"));
      return;
    }

    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      await completeOnboardingAPI(data.password, phoneValue);
      setMessage(t("completeSignup.accountCompletedSuccess"));
    } catch (err) {
      setError(
        authErrorMessage(err, t, "completeSignup.failedToCompleteSignup")
      );
    } finally {
      setLoading(false);
    }
  };

  const isPhoneValid = phoneValue ? isValidPhoneForCountry(phoneValue) : false;
  const isSubmitDisabled =
    loading || !isPhoneValid || !isPhoneVerified || phoneAvailable === false;

  return { onSubmit, isPhoneValid, isSubmitDisabled };
}
