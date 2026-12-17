import { useLanguage } from "../../../contexts/language/language-provider";
import { usePortalSetting } from "../../../contexts/PortalSettingsContext";
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

export function useSignupState() {
  // Basic state
  const { t } = useLanguage();
  const brandName = usePortalSetting("branding.brandName") ?? "";
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Phone and verification state
  const [phoneValue, setPhoneValue] = useState<string | undefined>(undefined);
  const [selectedCountry, setSelectedCountry] = useState<string>("IN");
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [phoneValidationError, setPhoneValidationError] = useState<
    string | null
  >(null);
  const isInitialMount = useRef(true);

  // OTP state
  const [otpCode, setOtpCode] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Availability checking state
  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const [phoneAvailable, setPhoneAvailable] = useState<boolean | null>(null);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [checkingPhone, setCheckingPhone] = useState(false);

  const navigate = useNavigate();

  return {
    t,
    brandName,
    isLoading,
    setIsLoading,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    error,
    setError,
    phoneValue,
    setPhoneValue,
    selectedCountry,
    setSelectedCountry,
    isPhoneVerified,
    setIsPhoneVerified,
    phoneValidationError,
    setPhoneValidationError,
    isInitialMount,
    otpCode,
    setOtpCode,
    showOtpInput,
    setShowOtpInput,
    isVerifyingPhone,
    setIsVerifyingPhone,
    resendTimer,
    setResendTimer,
    emailAvailable,
    setEmailAvailable,
    phoneAvailable,
    setPhoneAvailable,
    checkingEmail,
    setCheckingEmail,
    checkingPhone,
    setCheckingPhone,
    navigate,
  };
}
