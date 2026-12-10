import Lottie from "lottie-react";
import { loadingMessageKeys } from "./loadingMessageKeys";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function PositionMatchingAiLoading(
  props: Pick<
    ReturnType<typeof usePositionMatchingState>,
    "animationData" | "t" | "loadingMessageIndex" | "selectedPosition"
  >
) {
  const { animationData, loadingMessageIndex, selectedPosition, t } = props;
  return (
    <>
      <div className="advanced-loading-state">
        <div className="lottie-animation">
          {animationData ? (
            <Lottie
              animationData={animationData}
              style={{ width: 200, height: 200 }}
              loop={true}
              autoplay={true}
            />
          ) : (
            <div className="lottie-placeholder">
              <div className="loading-spinner"></div>
              <p>{t("positionMatching.ai.processing")}</p>
            </div>
          )}
        </div>
        <div className="ai-loading-message">
          <h3>
            {t(
              loadingMessageKeys[loadingMessageIndex]?.key ||
                "positionMatching.ai.processing"
            )}
          </h3>
          <div className="ai-progress-bar">
            <div
              className="ai-progress-fill"
              style={{
                width: `${
                  ((loadingMessageIndex + 1) / loadingMessageKeys.length) * 100
                }%`,
              }}
            ></div>
            <div className="progress-pulse"></div>
          </div>
          <p className="ai-loading-subtitle">
            {t("positionMatching.ai.trainingModels", {
              positionTitle: selectedPosition?.title || "",
            })}
          </p>
          <div className="algorithm-metrics">
            <span className="metric">
              {t("positionMatching.ai.accuracy", {
                percentage: (85 + Math.random() * 10).toFixed(1),
              })}
            </span>
            <span className="metric">
              {t("positionMatching.ai.processingVectors", {
                count: (loadingMessageIndex + 1) * 1247,
              })}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
