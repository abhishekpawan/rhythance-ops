import { useLanguage } from "../../../contexts/language/language-provider";
import { useNavigate } from "react-router-dom";
import { useState, useRef } from "react";
import { AuthToolbar } from "../../../components/SignedOutHelp/AuthToolbar";

export function useCompleteSignupState() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [phoneValue, setPhoneValue] = useState<string | undefined>(undefined);
  const [selectedCountry, setSelectedCountry] = useState<string>("IN");
  const [phoneValidationError, setPhoneValidationError] = useState<
    string | null
  >(null);
  const isInitialMount = useRef(true);
  const [linkExpired, setLinkExpired] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [phoneAvailable, setPhoneAvailable] = useState<boolean | null>(null);
  const [checkingPhone, setCheckingPhone] = useState(false);

  // Header actions component
  const headerActions = <AuthToolbar />;

  return {
    t,
    navigate,
    loading,
    setLoading,
    error,
    setError,
    message,
    setMessage,
    ready,
    setReady,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    phoneValue,
    setPhoneValue,
    selectedCountry,
    setSelectedCountry,
    phoneValidationError,
    setPhoneValidationError,
    isInitialMount,
    linkExpired,
    setLinkExpired,
    isPhoneVerified,
    setIsPhoneVerified,
    otpCode,
    setOtpCode,
    showOtpInput,
    setShowOtpInput,
    isVerifyingPhone,
    setIsVerifyingPhone,
    resendTimer,
    setResendTimer,
    phoneAvailable,
    setPhoneAvailable,
    checkingPhone,
    setCheckingPhone,
    headerActions,
  };
}
