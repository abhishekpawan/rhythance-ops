import { AppHeader } from "../../../components/AppHeader";
import { ArrowLeft } from "lucide-react";
import type { usePositionDraftsState } from "./usePositionDraftsState";
import type { createPositionDraftsHandlers } from "./createPositionDraftsHandlers";

export function PositionDraftsHeader(
  props: Pick<
    ReturnType<typeof usePositionDraftsState>,
    "t" | "success" | "error"
  > &
    Pick<ReturnType<typeof createPositionDraftsHandlers>, "handleNavigateBack">
) {
  const { error, handleNavigateBack, success, t } = props;
  return (
    <>
      <AppHeader
        title={t("positionDrafts.title")}
        actions={
          <button className="button" onClick={handleNavigateBack}>
            <ArrowLeft size={16} />
            <span>{t("positionDrafts.backToPositionManagement")}</span>
          </button>
        }
        statusMessage={success || error}
        statusType={error ? "error" : "success"}
      />
    </>
  );
}
