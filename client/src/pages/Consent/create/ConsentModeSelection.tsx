import type { useConsentCreateState } from "./useConsentCreateState";

export function ConsentModeSelection(
  props: Pick<
    ReturnType<typeof useConsentCreateState>,
    "t" | "consentMode" | "setConsentMode" | "setError"
  >
) {
  const { consentMode, setConsentMode, setError, t } = props;
  return (
    <>
      <div className="consent-mode-selection">
        <div className="consent-mode-label">
          {t("consent.create.step2.consentTypeLabel")}
        </div>
        <div className="consent-mode-options">
          <button
            type="button"
            className={`consent-mode-card ${
              consentMode === "standard" ? "active" : ""
            }`}
            onClick={() => {
              setConsentMode("standard");
              setError(null);
            }}
          >
            <span className="consent-mode-title">
              {t("consent.create.step2.modeStandardTitle")}
            </span>
            <span className="consent-mode-description">
              {t("consent.create.step2.modeStandardDescription")}
            </span>
          </button>
          <button
            type="button"
            className={`consent-mode-card ${
              consentMode === "autofill" ? "active" : ""
            }`}
            onClick={() => {
              setConsentMode("autofill");
              setError(null);
            }}
          >
            <span className="consent-mode-title">
              {t("consent.create.step2.modeAutofillTitle")}
            </span>
            <span className="consent-mode-description">
              {t("consent.create.step2.modeAutofillDescription")}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
