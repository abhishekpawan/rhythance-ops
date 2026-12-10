import { Users } from "lucide-react";
import { EmptyState } from "../../../components/EmptyState";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function PositionMatchingSelectPrompt(
  props: Pick<ReturnType<typeof usePositionMatchingState>, "t">
) {
  const { t } = props;
  return (
    <>
      <EmptyState
        className="empty-state"
        icon={<Users className="empty-icon" size={48} />}
        title={t("positionMatching.emptyState.selectPosition")}
        description={t("positionMatching.emptyState.selectPositionDescription")}
      />
    </>
  );
}
