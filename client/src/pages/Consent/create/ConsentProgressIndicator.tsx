import type { useConsentCreateState } from "./useConsentCreateState";

export function ConsentProgressIndicator(
  props: Pick<ReturnType<typeof useConsentCreateState>, "currentStep" | "t">
) {
  const { currentStep, t } = props;
  return (
    <>
      {/* Progress indicator */}
      <div className="progress-indicator card">
        <div className={`progress-step ${currentStep >= 1 ? "active" : ""}`}>
          <div className="step-number">1</div>
          <div className="step-label">
            {t("consent.create.steps.chooseType")}
          </div>
        </div>
        <div className="progress-line"></div>
        <div className={`progress-step ${currentStep >= 2 ? "active" : ""}`}>
          <div className="step-number">2</div>
          <div className="step-label">
            {t("consent.create.steps.selectDocument")}
          </div>
        </div>
        <div className="progress-line"></div>
        <div className={`progress-step ${currentStep >= 3 ? "active" : ""}`}>
          <div className="step-number">3</div>
          <div className="step-label">
            {t("consent.create.steps.selectRecipients")}
          </div>
        </div>
      </div>
    </>
  );
}
