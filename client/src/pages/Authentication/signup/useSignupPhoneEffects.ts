import { useEffect } from "react";
import type { useSignupState } from "./useSignupState";
import type { useSignupForm } from "./useSignupForm";
import type { useSignupAvailability } from "./useSignupAvailability";

export function useSignupPhoneEffects(
  ctx: ReturnType<typeof useSignupState> &
    ReturnType<typeof useSignupForm> &
    ReturnType<typeof useSignupAvailability>
) {
  const {
    clearErrors,
    isInitialMount,
    isValidPhoneForCountry,
    phoneValue,
    resendTimer,
    selectedCountry,
    setFormError,
    setPhoneValidationError,
    setResendTimer,
    setValue,
    t,
  } = ctx;
  // Phone value sync
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setValue("phoneNumber", phoneValue || "", { shouldValidate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneValue, setValue]);

  // Phone validation
  useEffect(() => {
    if (phoneValue) {
      const isValid = isValidPhoneForCountry(phoneValue);
      if (!isValid) {
        const countryName =
          selectedCountry === "CA"
            ? t("signup.validation.canadian")
            : t("signup.validation.indian");
        const msg = t("signup.validation.phoneValid", { country: countryName });
        setPhoneValidationError(msg);
        setFormError("phoneNumber", {
          type: "manual",
          message: msg,
        });
      } else {
        setPhoneValidationError(null);
        clearErrors("phoneNumber");
      }
    } else {
      setPhoneValidationError(null);
    }
  }, [phoneValue, selectedCountry, setFormError, clearErrors, t]);

  // Resend timer
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resendTimer]);

  return {};
}
