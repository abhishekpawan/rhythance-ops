import { AlertCircle } from "lucide-react";
import type { useProfileState } from "./useProfileState";

export function createRejectionReason(ctx: ReturnType<typeof useProfileState>) {
  const { profile, setShowFullRejectionReason, showFullRejectionReason, t } =
    ctx;
  // Helper function to get score color class based on percentage
  const renderRejectionReason = () => {
    // Show rejection reason if it exists, regardless of current status
    // This allows recruiters to see why a profile was previously rejected, even if it's now pending
    if (!profile?.rejectionReason) {
      return null;
    }

    const showToggle = profile.rejectionReason.length > 200;

    return (
      <div className="profile-rejection-reason">
        <div className="rejection-reason-header">
          <AlertCircle size={16} className="rejection-reason-icon" />
          <span className="rejection-reason-title">
            {profile.verificationStatus === "rejected"
              ? t("jobSeekerProfile.rejectionReason")
              : t("jobSeekerProfile.previousRejectionReason")}
          </span>
        </div>
        <div
          className={`rejection-reason-content ${
            showFullRejectionReason ? "expanded" : ""
          }`}
        >
          {profile.rejectionReason}
        </div>
        {showToggle && (
          <button
            className="toggle-rejection-btn"
            onClick={() => setShowFullRejectionReason(!showFullRejectionReason)}
          >
            {showFullRejectionReason
              ? t("jobSeekerProfile.showLess")
              : t("jobSeekerProfile.showFullReason")}
          </button>
        )}
      </div>
    );
  };

  return { renderRejectionReason };
}
