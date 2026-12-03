import { useEffect } from "react";
import { viewConsentByToken } from "../../../services/api/consent";
import { consentSigningMessage } from "./createConsentSigningErrors";
import type { useConsentSigningState } from "./useConsentSigningState";
import type { useConsentSigningSignedUrl } from "./useConsentSigningSignedUrl";

export function useConsentSigningLoad(
  ctx: ReturnType<typeof useConsentSigningState> &
    ReturnType<typeof useConsentSigningSignedUrl>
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
    token,
  } = ctx;
  // Load consent data
  useEffect(() => {
    const loadConsentData = async () => {
      if (!token) {
        setError(t("consent.invalidToken"));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const response = await viewConsentByToken(token);

        if (response.success) {
          setConsentData(response.data);
          // Reset PDF state when new document loads
          setPageNumber(1);
          setPdfLoading(true);
          setPdfError(null);
          setPdfUrl(null);

          // Load PDF URL if document path exists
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
            } catch (err) {
              console.error("Error loading PDF URL:", err);
              setPdfError(t("consent.pdfLoadError"));
            }
          }

          // Pre-fill name if already consented
          if (
            response.data.status === "completed" &&
            response.data.consentedName
          ) {
            setConsentedName(response.data.consentedName);
          }
        } else {
          setError(t("consent.loadFailed"));
        }
      } catch (err) {
        console.error("Error loading consent data:", err);
        setError(consentSigningMessage(err, t, "consent.loadFailed"));
      } finally {
        setLoading(false);
      }
    };

    loadConsentData();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the dependency list is the one it had before the split (the setters are stable)
  }, [token, t, getSignedUrl]);

  return {};
}
