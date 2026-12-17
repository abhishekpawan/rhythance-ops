import { XCircle, CheckCircle, Clock } from "lucide-react";
import type { useProfileState } from "./useProfileState";
import type { createProfileActions } from "./createProfileActions";

export function ProfileStatusModal(
  props: Pick<
    ReturnType<typeof useProfileState>,
    | "isStatusModalOpen"
    | "setIsStatusModalOpen"
    | "t"
    | "selectedStatus"
    | "setSelectedStatus"
    | "rejectionReasonError"
    | "rejectionReason"
    | "setRejectionReason"
    | "setRejectionReasonError"
  > & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<
      ReturnType<typeof createProfileActions>,
      "handleUpdateStatusFromModal"
    >
) {
  const {
    handleUpdateStatusFromModal,
    isStatusModalOpen,
    profile,
    rejectionReason,
    rejectionReasonError,
    selectedStatus,
    setIsStatusModalOpen,
    setRejectionReason,
    setRejectionReasonError,
    setSelectedStatus,
    t,
  } = props;
  return (
    <>
      {/* Status Update Modal */}
      <div
        className={`modal ${isStatusModalOpen ? "open" : ""}`}
        onClick={() => setIsStatusModalOpen(false)}
      >
        <div
          className="status-modal-content"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-header">
            <h3>{t("jobSeekerProfile.updateProfileStatus")}</h3>
            <button
              className="close-button"
              onClick={() => setIsStatusModalOpen(false)}
            >
              <XCircle size={20} className="icon" />
            </button>
          </div>
          <div className="modal-body">
            <div className="status-options">
              <div className="status-option">
                <input
                  type="radio"
                  id="status-verified"
                  name="status"
                  value="verified"
                  checked={selectedStatus === "verified"}
                  onChange={() => setSelectedStatus("verified")}
                  disabled={profile?.verificationStatus === "verified"}
                />
                <label
                  htmlFor="status-verified"
                  className={`status-label ${
                    profile?.verificationStatus === "verified" ? "disabled" : ""
                  }`}
                >
                  <CheckCircle className="status-icon verified" size={18} />
                  <span>{t("jobSeekerProfile.verified")}</span>
                </label>
              </div>

              <div className="status-option">
                <input
                  type="radio"
                  id="status-rejected"
                  name="status"
                  value="rejected"
                  checked={selectedStatus === "rejected"}
                  onChange={() => setSelectedStatus("rejected")}
                  disabled={profile?.verificationStatus === "rejected"}
                />
                <label
                  htmlFor="status-rejected"
                  className={`status-label ${
                    profile?.verificationStatus === "rejected" ? "disabled" : ""
                  }`}
                >
                  <XCircle className="status-icon rejected" size={18} />
                  <span>{t("jobSeekerProfile.rejected")}</span>
                </label>
              </div>

              <div className="status-option">
                <input
                  type="radio"
                  id="status-pending"
                  name="status"
                  value="pending"
                  checked={selectedStatus === "pending"}
                  onChange={() => setSelectedStatus("pending")}
                  disabled={profile?.verificationStatus === "pending"}
                />
                <label
                  htmlFor="status-pending"
                  className={`status-label ${
                    profile?.verificationStatus === "pending" ? "disabled" : ""
                  }`}
                >
                  <Clock className="status-icon pending" size={18} />
                  <span>{t("jobSeekerProfile.pending")}</span>
                </label>
              </div>
            </div>

            {/* Rejection reason textarea - only visible when rejected status is selected */}
            {selectedStatus === "rejected" && (
              <div className="rejection-reason-container">
                <label htmlFor="rejection-reason" className="form-label">
                  {t("jobSeekerProfile.rejectionReasonLabel")}{" "}
                  <span className="required">*</span>
                </label>
                <textarea
                  id="rejection-reason"
                  className={`form-textarea ${
                    rejectionReasonError ? "error-input" : ""
                  }`}
                  placeholder={t("jobSeekerProfile.rejectionReasonPlaceholder")}
                  value={rejectionReason}
                  onChange={(e) => {
                    setRejectionReason(e.target.value);
                    if (e.target.value.trim()) {
                      setRejectionReasonError(null);
                    }
                  }}
                  required
                />
                {rejectionReasonError && (
                  <p className="error-message rejection-error">
                    {rejectionReasonError}
                  </p>
                )}
                <p className="field-note">
                  {t("jobSeekerProfile.rejectionReasonNote")}
                </p>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button
              className="button secondary"
              onClick={() => setIsStatusModalOpen(false)}
            >
              {t("jobSeekerProfile.cancel")}
            </button>
            <button
              className="button primary"
              onClick={handleUpdateStatusFromModal}
            >
              {t("jobSeekerProfile.updateStatus")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
