import { useCallback } from "react";
import { sendOtpAPI, verifyOtpAPI } from "../../../services/api/auth";
import { authErrorMessage } from "../../../services/api/authErrors";
import type { useSignupState } from "./useSignupState";
import type { useSignupAvailability } from "./useSignupAvailability";

export function useSignupOtp(
  ctx: ReturnType<typeof useSignupState> &
    ReturnType<typeof useSignupAvailability>
) {
  const {
    isValidPhoneForCountry,
    otpCode,
    phoneAvailable,
    phoneValue,
    setError,
    setIsPhoneVerified,
    setIsVerifyingPhone,
    setOtpCode,
    setResendTimer,
    setShowOtpInput,
    t,
  } = ctx;
  // OTP functions
  const sendOtp = useCallback(async () => {
    if (!phoneValue || !isValidPhoneForCountry(phoneValue) || !phoneAvailable) {
      setError(t("signup.validation.phoneAvailable"));
      return;
    }

    setIsVerifyingPhone(true);
    setError(null);

    try {
      await sendOtpAPI(phoneValue);
      setOtpCode("");
      setShowOtpInput(true);
      setResendTimer(30);
    } catch (error) {
      setError(authErrorMessage(error, t, "signup.error.failedToSendCode"));
    } finally {
      setIsVerifyingPhone(false);
    }
  }, [phoneValue, phoneAvailable, t]);

  const verifyOtp = useCallback(async () => {
    if (!phoneValue || !otpCode || otpCode.length < 4) {
      setError(t("signup.validation.otpValid"));
      return;
    }

    setIsVerifyingPhone(true);
    setError(null);

    try {
      await verifyOtpAPI(phoneValue, otpCode);
      setIsPhoneVerified(true);
      setShowOtpInput(false);
    } catch (error) {
      setError(authErrorMessage(error, t, "signup.error.failedToVerifyCode"));
    } finally {
      setIsVerifyingPhone(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneValue, otpCode, t]);

  return { sendOtp, verifyOtp };
}
