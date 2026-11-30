import { CheckCircle, User, Calendar } from "lucide-react";
import type { useOnboardingConsentState } from "./useOnboardingConsentState";
import type { createOnboardingConsentFormat } from "./createOnboardingConsentFormat";

export function OnboardingCompletion(
  props: Pick<
    ReturnType<typeof useOnboardingConsentState>,
    "t" | "consentedName"
  > & {
    consentData: NonNullable<
      ReturnType<typeof useOnboardingConsentState>["consentData"]
    >;
  } & Pick<ReturnType<typeof createOnboardingConsentFormat>, "formatDate">
) {
  const { consentData, consentedName, formatDate, t } = props;
  return (
    <>
      <div className="ccp-completion-section">
        <div className="ccp-completion-header">
          <CheckCircle className="ccp-completion-icon" size={48} />
          <h3 className="ccp-completion-title">
            {t("consent.consentSuccessful")}
          </h3>
        </div>
        <div className="ccp-completion-details">
          <div className="ccp-completion-item">
            <User className="ccp-completion-detail-icon" size={16} />
            <div className="ccp-completion-info">
              <span className="ccp-completion-label">
                {t("consent.consentedBy")}:
              </span>
              <span className="ccp-completion-value">
                {consentData.consentedName || consentedName}
              </span>
            </div>
          </div>
          {consentData.completedAt && (
            <div className="ccp-completion-item">
              <Calendar className="ccp-completion-detail-icon" size={16} />
              <div className="ccp-completion-info">
                <span className="ccp-completion-label">
                  {t("consent.dateTime")}:
                </span>
                <span className="ccp-completion-value">
                  {formatDate(consentData.completedAt)}
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="ccp-completion-note">
          <p className="ccp-completion-text">{t("consent.redirecting")}</p>
        </div>
      </div>
    </>
  );
}
