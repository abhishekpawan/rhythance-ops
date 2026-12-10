import { Star, Minus, CheckCircle, Plus, Clock, Calendar } from "lucide-react";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingStatus } from "./usePositionMatchingStatus";
import type { usePositionMatchingOptions } from "./usePositionMatchingOptions";
import type { usePositionMatchingModal } from "./usePositionMatchingModal";

export function PositionMatchingCandidateList(
  props: Pick<
    ReturnType<typeof usePositionMatchingState>,
    | "candidates"
    | "assignedJobseekers"
    | "assignmentLoading"
    | "t"
    | "selectedPosition"
  > &
    Pick<ReturnType<typeof usePositionMatchingStatus>, "getSimilarityColor"> &
    Pick<
      ReturnType<typeof usePositionMatchingOptions>,
      "canRemoveAssignedJobseekers"
    > &
    Pick<ReturnType<typeof usePositionMatchingModal>, "openConfirmationModal">
) {
  const {
    assignedJobseekers,
    assignmentLoading,
    canRemoveAssignedJobseekers,
    candidates,
    getSimilarityColor,
    openConfirmationModal,
    selectedPosition,
    t,
  } = props;
  return (
    <>
      <div className="candidates-list">
        {candidates.map((candidate) => (
          <div key={candidate.id} className="candidate-card">
            <div className="candidate-header">
              <div className="candidate-info">
                <h4 className="candidate-name">{candidate.name}</h4>
                <p className="candidate-email">{candidate.email}</p>
                {candidate.mobile && (
                  <p className="candidate-mobile">{candidate.mobile}</p>
                )}
              </div>

              <div className="candidate-actions">
                <div
                  className="similarity-score"
                  style={{
                    color: getSimilarityColor(candidate.similarityScore),
                  }}
                >
                  <Star size={16} />
                  <span>{(candidate.similarityScore * 100).toFixed(1)}%</span>
                </div>

                {assignedJobseekers.some(
                  (js) => js.userId === candidate.candidateId
                ) ? (
                  canRemoveAssignedJobseekers ? (
                    <button
                      className="remove-btn"
                      onClick={() => openConfirmationModal("remove", candidate)}
                      disabled={assignmentLoading === candidate.candidateId}
                    >
                      {assignmentLoading === candidate.candidateId ? (
                        <>
                          <div className="loading-spinner small"></div>
                          {t("positionMatching.buttons.removing")}
                        </>
                      ) : (
                        <>
                          <Minus size={16} />
                          {t("buttons.remove")}
                        </>
                      )}
                    </button>
                  ) : (
                    <button className="assigned-btn" type="button" disabled>
                      <CheckCircle size={16} />
                      {t("positionMatching.status.assigned")}
                    </button>
                  )
                ) : (
                  <button
                    className="assign-btn"
                    onClick={() => openConfirmationModal("assign", candidate)}
                    disabled={
                      assignedJobseekers.length >=
                        (selectedPosition?.numberOfPositions || 0) ||
                      assignmentLoading === candidate.candidateId
                    }
                  >
                    {assignmentLoading === candidate.candidateId ? (
                      <>
                        <div className="loading-spinner small"></div>
                        {t("positionMatching.buttons.assigning")}
                      </>
                    ) : (
                      <>
                        <Plus size={16} />
                        {t("buttons.assign")}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="candidate-details">
              {candidate.bio && (
                <p className="candidate-bio">{candidate.bio}</p>
              )}

              <div className="candidate-meta">
                <div className="meta-item">
                  <Clock size={14} />
                  <span>
                    {candidate.experience || t("positionMatching.notSpecified")}
                  </span>
                </div>

                <div className="meta-item">
                  <Calendar size={14} />
                  <span>
                    {candidate.availability ||
                      t("positionMatching.notSpecified")}
                  </span>
                </div>

                <div
                  className={`availability-badge ${
                    candidate.isAvailable ? "available" : "unavailable"
                  }`}
                >
                  {candidate.isAvailable
                    ? t("positionMatching.status.available")
                    : t("positionMatching.status.unavailable")}
                </div>

                {candidate.weekendAvailability !== undefined && (
                  <div
                    className={`availability-badge ${
                      candidate.weekendAvailability
                        ? "weekend-available"
                        : "weekend-unavailable"
                    }`}
                  >
                    {candidate.weekendAvailability
                      ? t("positionMatching.status.weekendAvailable")
                      : t("positionMatching.status.noWeekends")}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
