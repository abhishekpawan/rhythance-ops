import type { useOnboardingConsentState } from "./useOnboardingConsentState";

export function createOnboardingConsentStatus(ctx: {
  consentData: NonNullable<
    ReturnType<typeof useOnboardingConsentState>["consentData"]
  >;
}) {
  const { consentData } = ctx;
  const isCompleted = consentData.status === "completed";

  return { isCompleted };
}
