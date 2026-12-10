import type { usePositionViewState } from "./usePositionViewState";
import type { createPositionViewHandlers } from "./createPositionViewHandlers";

export function PositionViewError(
  props: Pick<ReturnType<typeof usePositionViewState>, "error" | "t"> &
    Pick<ReturnType<typeof createPositionViewHandlers>, "handleNavigateBack">
) {
  const { error, handleNavigateBack, t } = props;
  return (
    <>
      <div className="client-view-container">
        <div className="error-container">
          <p className="error-message">
            {error || t("positionManagement.failedToLoadPosition")}
          </p>
          <div className="error-actions">
            <button className="button " onClick={handleNavigateBack}>
              {t("positionManagement.backToPositions")}
            </button>
            <button
              className="button primary"
              onClick={() => window.location.reload()}
            >
              {t("positionManagement.tryAgain")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
