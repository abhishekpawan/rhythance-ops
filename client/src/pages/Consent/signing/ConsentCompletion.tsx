import { CheckCircle, User, Calendar } from "lucide-react";
import type { useConsentSigningState } from "./useConsentSigningState";
import type { createConsentSigningFormat } from "../consentDates";

export function ConsentCompletion(
  props: Pick<ReturnType<typeof useConsentSigningState>, "t"> & {
    consentData: NonNullable<
      ReturnType<typeof useConsentSigningState>["consentData"]
    >;
  } & Pick<ReturnType<typeof createConsentSigningFormat>, "formatDate">
) {
  const { consentData, formatDate, t } = props;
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
                {consentData.consentedName}
              </span>
            </div>
          </div>
          <div className="ccp-completion-item">
            <Calendar className="ccp-completion-detail-icon" size={16} />
            <div className="ccp-completion-info">
              <span className="ccp-completion-label">
                {t("consent.dateTime")}:
              </span>
              <span className="ccp-completion-value">
                {consentData.completedAt
                  ? formatDate(consentData.completedAt)
                  : t("consent.common.notAvailable")}
              </span>
            </div>
          </div>
        </div>
        <div className="ccp-completion-note">
          <p className="ccp-completion-text">{t("consent.consentRecorded")}</p>
        </div>
      </div>
    </>
  );
}
