import PhoneInput from "react-phone-number-input";
import { Check } from "lucide-react";
import type { useSignupState } from "./useSignupState";
import type { useSignupForm } from "./useSignupForm";
import type { useSignupSubmit } from "./useSignupSubmit";
import type { useSignupOtp } from "./useSignupOtp";

export function SignupPhoneField(
  props: Pick<
    ReturnType<typeof useSignupState>,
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
    Pick<ReturnType<typeof useSignupForm>, "errors"> &
    Pick<ReturnType<typeof useSignupSubmit>, "isPhoneValid"> &
    Pick<ReturnType<typeof useSignupOtp>, "sendOtp" | "verifyOtp">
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
          {t("forms.phone")}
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
          >
            {isVerifyingPhone ? (
              <span className="loading-spinner-small"></span>
            ) : (
              t("signup.verifyPhone")
            )}
          </button>
        )}

        {isPhoneVerified && (
          <p className="success-message">{t("signup.phoneVerified")}</p>
        )}

        {showOtpInput && (
          <div className="otp-container">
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
            <div className="otp-actions">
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
                  ? t("signup.resendCodeWithTimer", {
                      seconds: resendTimer,
                    })
                  : t("signup.resendCode")}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
