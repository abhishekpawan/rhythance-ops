import { SignupFormData } from "../signupSchema";
import { registerUser } from "../../../lib/auth";
import type { useSignupState } from "./useSignupState";
import type { useSignupAvailability } from "./useSignupAvailability";

export function useSignupSubmit(
  ctx: ReturnType<typeof useSignupState> &
    ReturnType<typeof useSignupAvailability>
) {
  const {
    emailAvailable,
    isLoading,
    isPhoneVerified,
    isValidPhoneForCountry,
    navigate,
    phoneAvailable,
    phoneValue,
    setError,
    setIsLoading,
    t,
  } = ctx;
  const onSubmit = async (data: SignupFormData) => {
    // Validation checks
    if (emailAvailable === false) {
      setError(t("signup.validation.emailRegistered"));
      return;
    }

    if (phoneAvailable === false) {
      setError(t("signup.validation.phoneRegistered"));
      return;
    }

    if (phoneValue && !isPhoneVerified) {
      setError(t("signup.validation.verifyPhoneFirst"));
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await registerUser(
        data.email,
        data.password,
        data.name,
        data.phoneNumber
      );
      navigate("/verification-pending", { state: { email: data.email } });
    } catch (error) {
      setError(
        error instanceof Error ? error.message : t("signup.error.unexpected")
      );
    } finally {
      setIsLoading(false);
    }
  };

  const isPhoneValid = phoneValue ? isValidPhoneForCountry(phoneValue) : false;
  const isSubmitDisabled =
    isLoading ||
    (!!phoneValue && !isPhoneVerified) ||
    emailAvailable === false ||
    phoneAvailable === false;

  return { onSubmit, isPhoneValid, isSubmitDisabled };
}
