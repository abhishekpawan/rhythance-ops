import PhoneInput from "react-phone-number-input";
import { Check } from "lucide-react";
import type { useCompleteSignupState } from "./useCompleteSignupState";
import type { useCompleteSignupForm } from "./useCompleteSignupForm";
import type { useCompleteSignupSubmit } from "./useCompleteSignupSubmit";
import type { useCompleteSignupOtp } from "./useCompleteSignupOtp";

export function CompleteSignupPhoneField(
  props: Pick<
    ReturnType<typeof useCompleteSignupState>,
    | "t"
    | "phoneValue"
    | "setPhoneValue"
    | "isPhoneVerified"
    | "setSelectedCountry"
    | "phoneAvailable"
    | "checkingPhone"
    | "phoneValidationError"
    | "isVerifyingPhone"
    | "showOtpInput"
    | "otpCode"
    | "setOtpCode"
    | "resendTimer"
  > &
    Pick<ReturnType<typeof useCompleteSignupForm>, "errors"> &
    Pick<ReturnType<typeof useCompleteSignupSubmit>, "isPhoneValid"> &
    Pick<ReturnType<typeof useCompleteSignupOtp>, "sendOtp" | "verifyOtp">
) {
  const {
    checkingPhone,
    errors,
    isPhoneValid,
    isPhoneVerified,
    isVerifyingPhone,
    otpCode,
    phoneAvailable,
    phoneValidationError,
    phoneValue,
    resendTimer,
    sendOtp,
    setOtpCode,
    setPhoneValue,
    setSelectedCountry,
    showOtpInput,
    t,
    verifyOtp,
  } = props;
  return (
    <>
      <div className="form-group">
        <label htmlFor="phoneNumber" className="form-label">
          {t("completeSignup.mobileNumber")} *
        </label>
        <div className="input-container">
          <PhoneInput
            international
            countryCallingCodeEditable={false}
            defaultCountry="IN"
            countries={["IN", "CA"]}
            value={phoneValue}
            onChange={setPhoneValue}
            className="form-phone-input"
            disabled={isPhoneVerified}
            onCountryChange={(country) => setSelectedCountry(country || "IN")}
          />
          {phoneAvailable === true && (
            <div className="input-icon success-icon">
              <Check size={16} />
            </div>
          )}
        </div>
        {checkingPhone && (
          <p className="availability-message">{t("signup.checkingPhone")}</p>
        )}
        {(phoneValidationError || errors.phoneNumber) && !checkingPhone && (
          <p className="error-message">
            {phoneValidationError || errors.phoneNumber?.message}
          </p>
        )}
        {isPhoneValid && phoneAvailable && !isPhoneVerified && (
          <button
            type="button"
            className="button btn-hover-float"
            onClick={sendOtp}
            disabled={isVerifyingPhone}
            style={{ marginTop: 8 }}
          >
            {isVerifyingPhone ? (
              <span className="loading-spinner-small"></span>
            ) : (
              t("signup.verifyPhone")
            )}
          </button>
        )}
        {isPhoneVerified && (
          <p className="success-message" style={{ marginTop: 8 }}>
            {t("signup.phoneVerified")}
          </p>
        )}
        {showOtpInput && (
          <div className="otp-container" style={{ marginTop: 8 }}>
            <div className="otp-header">
              <p>{t("signup.enterVerificationCode")}</p>
            </div>
            <input
              type="text"
              className="form-input otp-input"
              placeholder={t("signup.verificationCodePlaceholder")}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              maxLength={6}
            />
            <div
              className="otp-actions"
              style={{ display: "flex", gap: 8, marginTop: 8 }}
            >
              <button
                type="button"
                className="button btn-hover-float"
                onClick={verifyOtp}
                disabled={isVerifyingPhone || otpCode.length < 4}
              >
                {isVerifyingPhone ? (
                  <span className="loading-spinner-small"></span>
                ) : (
                  t("signup.verifyCode")
                )}
              </button>
              <button
                type="button"
                className="button"
                onClick={sendOtp}
                disabled={isVerifyingPhone || resendTimer > 0}
              >
                {resendTimer > 0
                  ? t("signup.resendCodeWithTimer", { seconds: resendTimer })
                  : t("signup.resendCode")}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
