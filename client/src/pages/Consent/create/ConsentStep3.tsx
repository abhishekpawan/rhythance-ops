import { Users, X, Send } from "lucide-react";
import type { useConsentCreateState } from "./useConsentCreateState";
import type { createConsentRecipientHandlers } from "./createConsentRecipientHandlers";
import type { createConsentStepHandlers } from "./createConsentStepHandlers";

export function ConsentStep3(
  props: Pick<
    ReturnType<typeof useConsentCreateState>,
    | "currentStep"
    | "t"
    | "step3Data"
    | "setShowRecipientModal"
    | "error"
    | "loading"
  > &
    Pick<
      ReturnType<typeof createConsentRecipientHandlers>,
      | "getRecipientDisplayName"
      | "getRecipientDisplayEmail"
      | "handleRecipientRemove"
    > &
    Pick<ReturnType<typeof createConsentStepHandlers>, "handleSubmit">
) {
  const {
    currentStep,
    error,
    getRecipientDisplayEmail,
    getRecipientDisplayName,
    handleRecipientRemove,
    handleSubmit,
    loading,
    setShowRecipientModal,
    step3Data,
    t,
  } = props;
  return (
    <>
      {/* Step 3: Select Recipients */}
      {currentStep === 3 && (
        <div className="step-container animate-slide-in">
          <div className="card create-consent-card">
            <div className="card-header">
              <h2>{t("consent.create.step3.title")}</h2>
              <p>{t("consent.create.step3.description")}</p>
            </div>
            <div className="card-body">
              <div className="form-section recipients-form-section">
                <div className="recipients-section-header">
                  <label className="form-label">
                    <Users size={16} />
                    <span>
                      {t("consent.create.step3.selectedRecipients")} (
                      {step3Data.selectedRecipients.length})
                    </span>
                  </label>
                  <button
                    className="button secondary button-icon"
                    onClick={() => setShowRecipientModal(true)}
                  >
                    <Users size={16} />
                    <span>
                      {step3Data.selectedRecipients.length > 0
                        ? t("consent.create.step3.addMoreRecipients")
                        : t("consent.create.step3.selectRecipients")}
                    </span>
                  </button>
                </div>

                <div className="recipients-section">
                  {step3Data.selectedRecipients.length > 0 ? (
                    <div className="selected-recipients">
                      {step3Data.selectedRecipients.map((recipient) => (
                        <div key={recipient.id} className="recipient-chip">
                          <div className="recipient-info">
                            <span className="recipient-name">
                              {getRecipientDisplayName(recipient)}
                            </span>
                            <span className="recipient-email">
                              {getRecipientDisplayEmail(recipient)}
                            </span>
                          </div>
                          <button
                            className="remove-recipient-btn"
                            onClick={() => handleRecipientRemove(recipient.id)}
                            title={t("consent.create.step3.removeRecipient")}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-recipients-state">
                      <Users size={48} />
                      <p>{t("consent.create.step3.noRecipientsSelected")}</p>
                    </div>
                  )}
                </div>
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="form-actions recipient-submit-button">
                <button
                  className="button primary button-icon"
                  onClick={handleSubmit}
                  disabled={
                    loading || step3Data.selectedRecipients.length === 0
                  }
                >
                  <Send size={16} />
                  <span>
                    {loading
                      ? t("consent.create.step3.creating")
                      : t("consent.create.step3.createRequest")}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
