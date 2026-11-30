import { resendConsentEmails } from "../../../services/api/consent";
import type { useConsentDetailState } from "./useConsentDetailState";
import type { useConsentDetailRecords } from "./useConsentDetailRecords";

export function createConsentDetailActions(
  ctx: ReturnType<typeof useConsentDetailState> &
    ReturnType<typeof useConsentDetailRecords>
) {
  const {
    fetchRecords,
    navigate,
    selectedRecords,
    setError,
    setIsResendModalOpen,
    setIsResending,
    setMessage,
    setSelectedRecords,
    t,
  } = ctx;
  // Event handlers
  const handleBack = () => {
    navigate("/consent-dashboard");
  };

  const handleResendEmails = async () => {
    if (selectedRecords.size === 0) {
      setError(t("consent.detail.messages.selectRecordsToResend"));
      return;
    }

    setIsResending(true);
    try {
      const recordIds = Array.from(selectedRecords);
      await resendConsentEmails(recordIds);
      setMessage(
        t("consent.detail.messages.successfullyResent", {
          count: recordIds.length,
        })
      );
      setSelectedRecords(new Set());
      setIsResendModalOpen(false);

      // Refresh the records
      await fetchRecords();

      // Clear message after delay
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error("Error resending emails:", err);
      setError(
        err instanceof Error
          ? err.message
          : t("consent.detail.messages.failedToResend")
      );
    } finally {
      setIsResending(false);
    }
  };

  return { handleBack, handleResendEmails };
}
