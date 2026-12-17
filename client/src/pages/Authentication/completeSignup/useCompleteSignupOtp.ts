import { useCallback } from "react";
import {
  sendOtpAPI,
  authErrorMessage,
  verifyOtpAPI,
} from "../../../services/api/auth";
import { supabase } from "../../../lib/supabaseClient";
import type { useCompleteSignupState } from "./useCompleteSignupState";
import type { useCompleteSignupForm } from "./useCompleteSignupForm";

export function useCompleteSignupOtp(
  ctx: ReturnType<typeof useCompleteSignupState> &
    ReturnType<typeof useCompleteSignupForm>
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
  // OTP: send verification code
  const sendOtp = useCallback(async () => {
    if (!phoneValue || !isValidPhoneForCountry(phoneValue)) {
      setError(t("completeSignup.pleaseEnterValidPhone"));
      return;
    }

    if (phoneAvailable === false) {
      setError(t("signup.validation.phoneRegistered"));
      return;
    }

    setIsVerifyingPhone(true);
    setError(null);

    try {
      await sendOtpAPI(phoneValue);
      setOtpCode("");
      setShowOtpInput(true);
      setResendTimer(30);
    } catch (err) {
      setError(authErrorMessage(err, t, "signup.error.failedToSendCode"));
    } finally {
      setIsVerifyingPhone(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneValue, phoneAvailable, isValidPhoneForCountry, t]);

  // OTP: verify code
  const verifyOtp = useCallback(async () => {
    if (!phoneValue || !otpCode || otpCode.length < 4) {
      setError(t("signup.validation.otpValid"));
      return;
    }

    setIsVerifyingPhone(true);
    setError(null);

    try {
      await verifyOtpAPI(
        phoneValue,
        otpCode,
        (await supabase.auth.getSession()).data.session?.user.id
      );
      setIsPhoneVerified(true);
      setShowOtpInput(false);
    } catch (err) {
      setError(authErrorMessage(err, t, "signup.error.failedToVerifyCode"));
    } finally {
      setIsVerifyingPhone(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneValue, otpCode, t]);

  return { sendOtp, verifyOtp };
}
