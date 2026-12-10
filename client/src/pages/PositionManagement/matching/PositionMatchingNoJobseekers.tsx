import { Users } from "lucide-react";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function PositionMatchingNoJobseekers(
  props: Pick<ReturnType<typeof usePositionMatchingState>, "t">
) {
  const { t } = props;
  return (
    <>
      <div className="empty-state">
        <Users className="empty-icon" size={48} />
        <h3>{t("positionMatching.emptyState.noJobseekers")}</h3>
        <p>{t("positionMatching.emptyState.noJobseekersDescription")}</p>
      </div>
    </>
  );
}
