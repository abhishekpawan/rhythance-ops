import { useEffect } from "react";
import type { useOnboardingConsentState } from "./useOnboardingConsentState";

export function useOnboardingConsentRedirect(
  ctx: ReturnType<typeof useOnboardingConsentState>
) {
  const { employmentAgreementSigned, hasProfile, navigate } = ctx;
  // Redirect if already signed
  useEffect(() => {
    if (employmentAgreementSigned) {
      navigate(hasProfile ? "/dashboard" : "/profile/create", {
        replace: true,
      });
    }
  }, [employmentAgreementSigned, hasProfile, navigate]);

  return {};
}
