import { useLocation } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import { ConsentData } from "./consentSigningTypes";

export function useConsentSigningState() {
  const location = useLocation();
  const { t } = useLanguage();

  // State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [consentData, setConsentData] = useState<ConsentData | null>(null);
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

  // Extract token from URL
  const token = new URLSearchParams(location.search).get("token");

  return {
    location,
    t,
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
    token,
  };
}
