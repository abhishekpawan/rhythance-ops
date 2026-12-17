import { isValidPhoneNumber } from "../../../utils/validation";
import { useEffect } from "react";
import {
  checkAuthEmailAvailability,
  checkPhoneAvailability,
} from "../../../services/api/auth";
import type { useSignupState } from "./useSignupState";
import type { useSignupForm } from "./useSignupForm";

export function useSignupAvailability(
  ctx: ReturnType<typeof useSignupState> & ReturnType<typeof useSignupForm>
) {
  const {
    clearErrors,
    debouncedEmail,
    debouncedPhone,
    selectedCountry,
    setCheckingEmail,
    setCheckingPhone,
    setEmailAvailable,
    setFormError,
    setPhoneAvailable,
  } = ctx;
  // Validation helpers
  const isValidEmail = (email: string): boolean =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isValidPhoneForCountry = (phone: string): boolean =>
    phone ? isValidPhoneNumber(phone, selectedCountry) : false;

  // Email availability check
  useEffect(() => {
    if (!debouncedEmail || !isValidEmail(debouncedEmail)) {
      setEmailAvailable(null);
      return;
    }

    setCheckingEmail(true);
    checkAuthEmailAvailability(debouncedEmail)
      .then((result) => {
        setEmailAvailable(result.available);
        if (!result.available) {
          setFormError("email", {
            type: "manual",
            message:
              "This email is already registered. Please use a different email or log in.",
          });
        } else {
          clearErrors("email");
        }
      })
      .catch(() => setEmailAvailable(null))
      .finally(() => setCheckingEmail(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedEmail, setFormError, clearErrors]);

  // Phone availability check
  useEffect(() => {
    if (!debouncedPhone || !isValidPhoneForCountry(debouncedPhone)) {
      setPhoneAvailable(null);
      return;
    }

    setCheckingPhone(true);
    checkPhoneAvailability(debouncedPhone)
      .then((result) => {
        setPhoneAvailable(result.available);
        if (!result.available) {
          setFormError("phoneNumber", {
            type: "manual",
            message:
              "This phone number is already registered. Please use a different number.",
          });
        } else {
          clearErrors("phoneNumber");
        }
      })
      .catch(() => setPhoneAvailable(null))
      .finally(() => setCheckingPhone(false));
  }, [debouncedPhone, setFormError, clearErrors]);

  return { isValidEmail, isValidPhoneForCountry };
}
