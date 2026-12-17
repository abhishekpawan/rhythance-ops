import { ExtendedJobSeekerProfile } from "./managementTypes";
import { documentNeedsAttention } from "../../../utils/aiValidation";
import { CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";
import type { useManagementState } from "./useManagementState";

export function createManagementHelpers(
  ctx: ReturnType<typeof useManagementState>
) {
  const { t } = ctx;
  // Check if a profile needs attention based on AI validation
  const profileNeedsAttention = (
    profile: ExtendedJobSeekerProfile
  ): boolean => {
    // Only check for pending profiles
    if (profile.status !== "pending") return false;

    // Check if profile has documents with AI validation issues
    if (!profile.documents || profile.documents.length === 0) return false;

    return profile.documents.some(documentNeedsAttention);
  };

  // Get the effective status for display (including the 'need attention' status)
  const getEffectiveStatus = (profile: ExtendedJobSeekerProfile): string => {
    if (profile.status === "pending" && profileNeedsAttention(profile)) {
      return "need-attention";
    }
    return profile.status;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "verified":
        return <CheckCircle className="status-icon verified" size={12} />;
      case "rejected":
        return <XCircle className="status-icon rejected" size={12} />;
      case "pending":
        return <Clock className="status-icon pending" size={12} />;
      case "need-attention":
      case "needs attention":
        return (
          <AlertTriangle className="status-icon need-attention" size={12} />
        );
      default:
        return <Clock className="status-icon pending" size={12} />;
    }
  };

  const formatStatusLabel = (status: string): string => {
    if (status === "need-attention")
      return t("jobseekerManagement.status.needsAttention");
    return (
      t(`jobseekerManagement.status.${status}`) ||
      status.charAt(0).toUpperCase() + status.slice(1)
    );
  };

  return {
    profileNeedsAttention,
    getEffectiveStatus,
    getStatusIcon,
    formatStatusLabel,
  };
}
