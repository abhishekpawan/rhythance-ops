import { useEffect } from "react";
import { getJobseekerOnboardingConsent } from "../../../services/api/consent";
import type { useOnboardingConsentState } from "./useOnboardingConsentState";
import type { useOnboardingConsentSignedUrl } from "./useOnboardingConsentSignedUrl";

export function useOnboardingConsentLoad(
  ctx: ReturnType<typeof useOnboardingConsentState> &
    ReturnType<typeof useOnboardingConsentSignedUrl>
) {
  const {
    getSignedUrl,
    setConsentData,
    setConsentedName,
    setError,
    setLoading,
    setPageNumber,
    setPdfError,
    setPdfLoading,
    setPdfUrl,
    t,
  } = ctx;
  // Load consent data
  useEffect(() => {
    const loadConsentData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await getJobseekerOnboardingConsent();

        if (response.success) {
          setConsentData(response.data);
          setPageNumber(1);
          setPdfLoading(true);
          setPdfError(null);
          setPdfUrl(null);

          // If already completed, pre-fill name
          if (
            response.data.status === "completed" &&
            response.data.consentedName
          ) {
            setConsentedName(response.data.consentedName);
          }

          // Load PDF URL
          if (response.data.document.filePath) {
            try {
              const signedUrl = await getSignedUrl(
                response.data.document.filePath
              );
              if (signedUrl) {
                setPdfUrl(signedUrl);
              } else {
                setPdfError(t("consent.pdfLoadError"));
              }
            } catch {
              setPdfError(t("consent.pdfLoadError"));
            }
          }
        } else {
          setError(t("consent.loadFailed"));
        }
      } catch (err) {
        console.error("Error loading onboarding consent:", err);
        setError(t("consent.loadFailed"));
      } finally {
        setLoading(false);
      }
    };

    loadConsentData();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [t, getSignedUrl]);

  return {};
}
