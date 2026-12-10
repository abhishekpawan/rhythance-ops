import { Users } from "lucide-react";
import { EmptyState } from "../../../components/EmptyState";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function PositionMatchingNoJobseekers(
  props: Pick<ReturnType<typeof usePositionMatchingState>, "t">
) {
  const { t } = props;
  return (
    <>
      <EmptyState
        className="empty-state"
        icon={<Users className="empty-icon" size={48} />}
        title={t("positionMatching.emptyState.noJobseekers")}
        description={t("positionMatching.emptyState.noJobseekersDescription")}
      />
    </>
  );
}
