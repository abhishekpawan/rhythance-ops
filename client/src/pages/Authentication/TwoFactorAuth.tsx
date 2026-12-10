import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, Navigate, useNavigate } from "react-router-dom";
import { Shield, CheckCircle } from "lucide-react";
import { sendSignInCodeAPI } from "../../services/api/signInCode";
import { authErrorMessage } from "../../services/api/authErrors";
import { complete2FA } from "../../lib/auth";
import "../../styles/variables.css";
import "../../styles/pages/TwoFactorAuth.css";
import "../../styles/components/button.css";
import { AppHeader } from "../../components/AppHeader";
import { AuthToolbar } from "../../components/SignedOutHelp/AuthToolbar";
import { useLanguage } from "../../contexts/language/language-provider";

export function TwoFactorAuth() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Get data from navigation state (only exists on fresh navigation from login)
  const user = location.state?.user;
  const email = location.state?.email;
  const password = location.state?.password;
  const phoneNumber = user?.user_metadata?.phoneNumber;
  
  // Check if we have all required data (should only be present from login redirect)
  const hasRequiredState = !!(user && phoneNumber && email && password);
  
  const [otpCode, setOtpCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState(false);

  // Clear location state immediately to prevent persistence
  useEffect(() => {
    if (!hasRequiredState) return;
    
    // Clear the navigation state to prevent refresh access
    window.history.replaceState({}, document.title, window.location.pathname);
  }, [hasRequiredState]);

  const sendOtp = useCallback(async () => {
    // Only send OTP if we have required state
    if (!phoneNumber || !hasRequiredState) return;
    
    setIsResending(true);
    setError(null);
    setResendSuccess(false);

    try {
      await sendSignInCodeAPI(email, password);
      setOtpCode("");
      setResendTimer(30);
      setResendSuccess(true);
    } catch (error) {
      setError(authErrorMessage(error, t, 'twoFactor.error.failedToSendCode'));
    } finally {
      setIsResending(false);
    }
  }, [phoneNumber, hasRequiredState, email, password, t]);

  const verifyOtp = useCallback(async () => {
    if (!phoneNumber || !otpCode || otpCode.length < 4 || !email || !password) {
      setError(t('twoFactor.validation.otpValid'));
      return;
    }

    setIsVerifying(true);
    setError(null);

    try {
      // The server checks the code against the phone number on file, then creates the session
      await complete2FA(email, password, otpCode);
      
      // 2FA verification successful, proceed to dashboard
      navigate("/dashboard");
    } catch (error) {
      setError(authErrorMessage(error, t, 'twoFactor.error.failedToVerifyCode'));
    } finally {
      setIsVerifying(false);
    }
  }, [phoneNumber, otpCode, email, password, navigate, t]);

  // Send the first code once per visit to this screen. `sendOtp` changes whenever the language provider
  // re-renders (it depends on `t`), and this effect runs twice in development: without the guard each of those
  // re-runs texted the number again and cleared the digits already typed. Resend is the button below.
  const firstCodeSent = useRef(false);
  useEffect(() => {
    if (hasRequiredState && phoneNumber && !firstCodeSent.current) {
      firstCodeSent.current = true;
      sendOtp();
    }
  }, [sendOtp, phoneNumber, hasRequiredState]);

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // If accessed without proper credentials, redirect to login
  if (!hasRequiredState) {
    return <Navigate to="/login" replace />;
  }

  // Mask phone number for display (show last 4 digits)
  const maskedPhone = phoneNumber.replace(/(\d{1,3})(\d{3,})(\d{4})/, "$1***$3");

  return (
    <>
      <AppHeader
        title={t('auth.twoFactorAuth')}
        actions={<AuthToolbar />}
        hideHamburgerMenu={true}
      />
      <div className="centered-container">
        <div className="centered-card">
          <div className="icon-circle">
            <Shield />
          </div>

          <h1 className="auth-card-title">{t('auth.twoFactorAuth')}</h1>

          <p>
            {t('twoFactor.instructions', { phone: maskedPhone })}
          </p>

          <div className="card-actions">
            {error && <div className="error-container">{error}</div>}

            <div className="otp-container">
              <input
                type="text"
                className="form-input otp-input"
                placeholder={t('twoFactor.verificationCodePlaceholder')}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isVerifying && otpCode.length >= 4) {
                    verifyOtp();
                  }
                }}
                maxLength={6}
                autoFocus
              />
              
              <div className="otp-actions">
                <button
                  className="button btn-hover-float"
                  onClick={verifyOtp}
                  disabled={isVerifying || otpCode.length < 4}
                >
                  {isVerifying ? (
                    <span className="loading-spinner-small"></span>
                  ) : (
                    t('twoFactor.verifyCode')
                  )}
                </button>
                
                {resendSuccess ? (
                  <div className="success-message">
                    <CheckCircle size={16} style={{ marginRight: "8px" }} />
                    {t('twoFactor.verificationCodeSent')}
                  </div>
                ) : (
                  <p className="text-muted">
                    {t('twoFactor.notReceived')}
                  </p>
                )}

                <button
                  className="button outline"
                  onClick={sendOtp}
                  disabled={isResending || resendTimer > 0}
                >
                  {isResending ? (
                    <span className="loading-spinner-small"></span>
                  ) : resendTimer > 0 ? (
                    t('twoFactor.resendCodeWithTimer', { seconds: resendTimer })
                  ) : (
                    t('twoFactor.resendCode')
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
} 