import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingOptions } from "./usePositionMatchingOptions";

export function PositionMatchingSummary(
  props: Pick<
    ReturnType<typeof usePositionMatchingState>,
    "t" | "assignedJobseekers"
  > & {
    selectedPosition: NonNullable<
      ReturnType<typeof usePositionMatchingState>["selectedPosition"]
    >;
  } & Pick<ReturnType<typeof usePositionMatchingOptions>, "vacantSlotsCount">
) {
  const { assignedJobseekers, selectedPosition, t, vacantSlotsCount } = props;
  return (
    <>
      {/* Assignment Summary */}
      <div className="assignment-summary">
        <h4>{t("positionMatching.assignmentStatus")}</h4>
        <div className="status-overview">
          <div className="status-item filled">
            <span className="status-count">{assignedJobseekers.length}</span>
            <span className="status-label">
              {t("positionMatching.status.assigned")}
            </span>
          </div>
          <div className="status-item vacant">
            <span className="status-count">{vacantSlotsCount}</span>
            <span className="status-label">
              {t("positionMatching.status.vacant")}
            </span>
          </div>
          <div className="status-item total">
            <span className="status-count">
              {selectedPosition.numberOfPositions}
            </span>
            <span className="status-label">
              {t("positionMatching.status.total")}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
