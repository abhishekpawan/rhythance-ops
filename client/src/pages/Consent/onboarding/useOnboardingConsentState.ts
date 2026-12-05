import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useAuth } from "../../../contexts/AuthContext";
import { useState } from "react";
import { OnboardingConsentData } from "./onboardingConsentTypes";

export function useOnboardingConsentState() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { user, hasProfile, employmentAgreementSigned } = useAuth();

  // State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [consentData, setConsentData] = useState<OnboardingConsentData | null>(
    null
  );
  const [consentedName, setConsentedName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // PDF viewer state
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pdfLoading, setPdfLoading] = useState<boolean>(true);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(1.0);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  return {
    navigate,
    t,
    language,
    user,
    hasProfile,
    employmentAgreementSigned,
    loading,
    setLoading,
    error,
    setError,
    consentData,
    setConsentData,
    consentedName,
    setConsentedName,
    submitting,
    setSubmitting,
    isSubmitted,
    setIsSubmitted,
    numPages,
    setNumPages,
    pageNumber,
    setPageNumber,
    pdfLoading,
    setPdfLoading,
    pdfError,
    setPdfError,
    scale,
    setScale,
    pdfUrl,
    setPdfUrl,
    windowSize,
    setWindowSize,
  };
}
