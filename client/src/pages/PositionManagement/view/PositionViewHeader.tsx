import { AppHeader } from "../../../components/AppHeader";
import { ArrowLeft, Edit } from "lucide-react";
import type { createPositionViewTitle } from "./createPositionViewTitle";
import type { usePositionViewState } from "./usePositionViewState";
import type { createPositionViewHandlers } from "./createPositionViewHandlers";

export function PositionViewHeader(
  props: Pick<ReturnType<typeof createPositionViewTitle>, "positionTitle"> &
    Pick<ReturnType<typeof usePositionViewState>, "t" | "error"> &
    Pick<
      ReturnType<typeof createPositionViewHandlers>,
      "handleNavigateBack" | "confirmEditPosition"
    >
) {
  const { confirmEditPosition, error, handleNavigateBack, positionTitle, t } =
    props;
  return (
    <>
      <AppHeader
        title={positionTitle || t("positionManagement.positionDetails")}
        actions={
          <>
            <button className="button" onClick={handleNavigateBack}>
              <ArrowLeft size={16} />
              <span>{t("positionManagement.backToPositions")}</span>
            </button>
            <button className="button secondary" onClick={confirmEditPosition}>
              <Edit size={16} />
              {t("buttons.edit")}
            </button>
          </>
        }
        statusMessage={error}
        statusType="error"
      />
    </>
  );
}
