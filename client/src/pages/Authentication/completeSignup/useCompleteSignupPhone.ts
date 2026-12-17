import { useEffect } from "react";
import { checkPhoneAvailability } from "../../../services/api/auth";
import type { useCompleteSignupState } from "./useCompleteSignupState";
import type { useCompleteSignupForm } from "./useCompleteSignupForm";

export function useCompleteSignupPhone(
  ctx: ReturnType<typeof useCompleteSignupState> &
    ReturnType<typeof useCompleteSignupForm>
) {
  const {
    debouncedPhone,
    isInitialMount,
    isValidPhoneForCountry,
    phoneAvailable,
    phoneValue,
    resendTimer,
    selectedCountry,
    setCheckingPhone,
    setIsPhoneVerified,
    setPhoneAvailable,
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
          setPhoneValidationError(t("signup.validation.phoneRegistered"));
        }
      })
      .catch(() => setPhoneAvailable(null))
      .finally(() => setCheckingPhone(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedPhone, isValidPhoneForCountry, t]);

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resendTimer]);

  // Phone validation
  useEffect(() => {
    if (phoneValue) {
      const isValid = isValidPhoneForCountry(phoneValue);
      if (!isValid) {
        const countryName =
          selectedCountry === "CA"
            ? t("completeSignup.canadian")
            : t("completeSignup.indian");
        setPhoneValidationError(
          t("completeSignup.validPhoneRequired", { country: countryName })
        );
        setIsPhoneVerified(false);
      } else if (phoneAvailable === false) {
        setPhoneValidationError(t("signup.validation.phoneRegistered"));
        setIsPhoneVerified(false);
      } else {
        setPhoneValidationError(null);
      }
    } else {
      setPhoneValidationError(null);
      setIsPhoneVerified(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneValue, selectedCountry, phoneAvailable, isValidPhoneForCountry, t]);

  return {};
}
