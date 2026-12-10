import { Mail, User, Minus } from "lucide-react";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingOptions } from "./usePositionMatchingOptions";
import type { usePositionMatchingModal } from "./usePositionMatchingModal";

export function PositionMatchingSlots(
  props: Pick<
    ReturnType<typeof usePositionMatchingState>,
    | "t"
    | "sendEmailOnRemove"
    | "setSendEmailOnRemove"
    | "assignedJobseekersLoading"
    | "assignedJobseekers"
    | "assignmentLoading"
  > &
    Pick<
      ReturnType<typeof usePositionMatchingOptions>,
      "canRemoveAssignedJobseekers" | "vacantSlots"
    > &
    Pick<ReturnType<typeof usePositionMatchingModal>, "openConfirmationModal">
) {
  const {
    assignedJobseekers,
    assignedJobseekersLoading,
    assignmentLoading,
    canRemoveAssignedJobseekers,
    openConfirmationModal,
    sendEmailOnRemove,
    setSendEmailOnRemove,
    t,
    vacantSlots,
  } = props;
  return (
    <>
      {/* Position Slots */}
      <div className="position-slots">
        <div className="position-slots-header">
          <h4>{t("positionMatching.positionSlots")}</h4>
          {canRemoveAssignedJobseekers && (
            <label className="checkbox-filter removal-email-toggle">
              <input
                type="checkbox"
                checked={sendEmailOnRemove}
                onChange={(e) => setSendEmailOnRemove(e.target.checked)}
              />
              <Mail size={14} className="email-toggle-icon" />
              <span>{t("positionMatching.filters.sendEmailOnRemove")}</span>
            </label>
          )}
        </div>
        <div className="slots-container">
          {/* Loading State for Assigned Jobseekers */}
          {assignedJobseekersLoading && (
            <div className="slots-loading">
              <div className="loading-spinner"></div>
              <span>{t("positionMatching.loadingAssignedJobseekers")}</span>
            </div>
          )}

          {/* Assigned Slots */}
          {!assignedJobseekersLoading &&
            assignedJobseekers.map((jobseeker, index) => (
              <div key={jobseeker.id} className="slot-card assigned">
                <div className="slot-content">
                  <div className="jobseeker-info">
                    <div className="jobseeker-info-header">
                      <span className="slot-number">#{index + 1}</span>
                      <User size={16} />
                    </div>
                    <div>
                      <p className="jobseeker-name">{jobseeker.name}</p>
                      <p className="jobseeker-email">{jobseeker.email}</p>
                      {jobseeker.mobile && (
                        <p className="jobseeker-mobile">{jobseeker.mobile}</p>
                      )}
                    </div>
                  </div>
                  <div className="slot-actions">
                    {canRemoveAssignedJobseekers ? (
                      <button
                        className="remove-slot-btn"
                        onClick={() =>
                          openConfirmationModal("remove", jobseeker)
                        }
                        disabled={
                          assignmentLoading === jobseeker.userId ||
                          assignmentLoading === jobseeker.id
                        }
                      >
                        {assignmentLoading === jobseeker.userId ||
                        assignmentLoading === jobseeker.id ? (
                          <div className="loading-spinner small"></div>
                        ) : (
                          <Minus size={14} />
                        )}
                      </button>
                    ) : (
                      <button
                        className="assigned-slot-btn"
                        type="button"
                        disabled
                      >
                        {t("positionMatching.status.assigned")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

          {/* Vacant Slots */}
          {!assignedJobseekersLoading &&
            vacantSlots.map((_, index) => (
              <div key={`vacant-${index}`} className="slot-card vacant">
                <div className="slot-header">
                  <span className="slot-number">
                    #{assignedJobseekers.length + index + 1}
                  </span>
                </div>
                <div className="slot-content">
                  <div className="vacant-indicator">
                    <User size={16} />
                    <span>{t("positionMatching.positionVacant")}</span>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </>
  );
}
