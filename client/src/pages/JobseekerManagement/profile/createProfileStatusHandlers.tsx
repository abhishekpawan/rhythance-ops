import { updateJobseekerStatus } from "../../../services/api/jobseeker";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import { formatProfileDate } from "../profileDates";
import type { useProfileState } from "./useProfileState";

export function createProfileStatusHandlers(
  ctx: ReturnType<typeof useProfileState>
) {
  const {
    id,
    profile,
    rejectionReason,
    setProfile,
    setRejectionReason,
    setRejectionReasonError,
    language,
    setUpdateStatus,
    t,
  } = ctx;
  const handleStatusUpdate = async (
    newStatus: "verified" | "rejected" | "pending"
  ) => {
    if (!profile || !id) return;

    // Clear previous error
    setRejectionReasonError(null);

    // Require rejection reason when rejecting a profile
    if (newStatus === "rejected" && !rejectionReason.trim()) {
      setRejectionReasonError(t("messages.rejectionReasonRequired"));
      return;
    }

    try {
      setUpdateStatus("Updating status...");
      const response = await updateJobseekerStatus(
        id,
        newStatus,
        newStatus === "rejected" ? rejectionReason : null
      );

      // Check the structure of the response to find the correct property

      // Preserve the original documents with AI validation data
      const preservedDocuments = profile.documents || [];

      // If response includes profile data with the updated status
      if (response.profile) {
        // Make sure we preserve the correct structure and documents
        setProfile({
          ...profile,
          ...response.profile,
          // Keep the original documents with AI validation intact
          documents: preservedDocuments,
          verificationStatus:
            response.profile.status ||
            response.profile.verificationStatus ||
            newStatus,
          rejectionReason: newStatus === "rejected" ? rejectionReason : null,
        });
      } else {
        // If direct response or unknown structure, just update the local status
        setProfile({
          ...profile,
          verificationStatus: newStatus,
          rejectionReason: newStatus === "rejected" ? rejectionReason : null,
        });
      }

      // Clear rejection reason after successful update
      if (newStatus === "rejected") {
        setRejectionReason("");
      }

      setUpdateStatus(`Profile status updated to ${newStatus}`);

      setTimeout(() => setUpdateStatus(null), 3000);
    } catch (err) {
      setUpdateStatus(
        err instanceof Error ? err.message : t("messages.failedToUpdateStatus")
      );
      console.error("Error updating status:", err);

      setTimeout(() => setUpdateStatus(null), 3000);
    }
  };

  const getStatusIcon = () => {
    const status = profile?.verificationStatus || "pending";

    switch (status) {
      case "verified":
        return <CheckCircle className="status-icon verified" />;
      case "rejected":
        return <XCircle className="status-icon rejected" />;
      case "pending":
        return <Clock className="status-icon pending" />;
      default:
        return <Clock className="status-icon pending" />; // Default to pending icon
    }
  };

  const formatDate = (value?: string | null, showTime: boolean = true) =>
    formatProfileDate(value, showTime, language);

  return { handleStatusUpdate, getStatusIcon, formatDate };
}
