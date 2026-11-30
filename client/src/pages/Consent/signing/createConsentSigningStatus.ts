import type { useConsentSigningState } from "./useConsentSigningState";

export function createConsentSigningStatus(ctx: {
  consentData: NonNullable<
    ReturnType<typeof useConsentSigningState>["consentData"]
  >;
}) {
  const { consentData } = ctx;
  const isCompleted = consentData.status === "completed";
  const isExpired = consentData.status === "expired";

  return { isCompleted, isExpired };
}
