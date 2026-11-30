import { X, Search, Users } from "lucide-react";
import { ClientOption, JobseekerOption } from "./consentCreateTypes";
import type { useConsentCreateState } from "./useConsentCreateState";
import type { createConsentRecipientHandlers } from "./createConsentRecipientHandlers";

export function ConsentRecipientModal(
  props: Pick<
    ReturnType<typeof useConsentCreateState>,
    | "showRecipientModal"
    | "setShowRecipientModal"
    | "step1Data"
    | "t"
    | "recipientSearch"
    | "setRecipientSearch"
    | "step3Data"
    | "availableRecipients"
    | "loadingRecipients"
  > &
    Pick<
      ReturnType<typeof createConsentRecipientHandlers>,
      | "areAllSelected"
      | "handleUnselectAll"
      | "handleSelectAll"
      | "filteredRecipients"
      | "handleRecipientRemove"
      | "handleRecipientSelect"
      | "getRecipientDisplayName"
      | "getRecipientDisplayEmail"
    >
) {
  const {
    areAllSelected,
    availableRecipients,
    filteredRecipients,
    getRecipientDisplayEmail,
    getRecipientDisplayName,
    handleRecipientRemove,
    handleRecipientSelect,
    handleSelectAll,
    handleUnselectAll,
    loadingRecipients,
    recipientSearch,
    setRecipientSearch,
    setShowRecipientModal,
    showRecipientModal,
    step1Data,
    step3Data,
    t,
  } = props;
  return (
    <>
      {/* Recipients selection modal */}
      {showRecipientModal && (
        <div className="consent-modal">
          <div
            className="modal-overlay"
            onClick={() => setShowRecipientModal(false)}
          >
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>
                  {step1Data.recipientType === "client"
                    ? t("consent.create.modal.selectClients")
                    : t("consent.create.modal.selectJobseekers")}
                </h3>
                <button
                  className="modal-close-btn"
                  onClick={() => setShowRecipientModal(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="modal-body">
                <div className="search-section">
                  <div className="search-box">
                    <Search size={16} className="search-icon" />
                    <input
                      type="text"
                      placeholder={`${t("consent.create.modal.search")} ${
                        step1Data.recipientType === "client"
                          ? t("consent.filters.client")
                          : t("consent.filters.jobseeker")
                      }...`}
                      value={recipientSearch}
                      onChange={(e) => setRecipientSearch(e.target.value)}
                      className="search-input"
                    />
                  </div>
                  <div className="select-all-section">
                    <button
                      className={`button secondary button-icon select-all-btn ${
                        step3Data.selectedRecipients.length > 0
                          ? "has-selections"
                          : ""
                      }`}
                      onClick={
                        areAllSelected ? handleUnselectAll : handleSelectAll
                      }
                      disabled={availableRecipients.length === 0}
                    >
                      <Users size={16} />
                      <span>
                        {areAllSelected
                          ? t("consent.create.modal.unselectAll")
                          : t("consent.create.modal.selectAll")}
                        {filteredRecipients.length > 0 &&
                          ` (${filteredRecipients.length})`}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="recipients-list">
                  {loadingRecipients ? (
                    <div className="loading-state">
                      {t("consent.create.modal.loadingRecipients")}
                    </div>
                  ) : filteredRecipients.length === 0 ? (
                    <div className="empty-state">
                      {recipientSearch
                        ? `${t("consent.create.modal.noMatch")} ${
                            step1Data.recipientType === "client"
                              ? t("consent.filters.client")
                              : t("consent.filters.jobseeker")
                          }`
                        : `${t("consent.create.modal.noFound")} ${
                            step1Data.recipientType === "client"
                              ? t("consent.filters.client")
                              : t("consent.filters.jobseeker")
                          }`}
                    </div>
                  ) : (
                    filteredRecipients.map((recipient) => {
                      const isSelected = step3Data.selectedRecipients.some(
                        (r: ClientOption | JobseekerOption) =>
                          r.id === recipient.id
                      );
                      return (
                        <div
                          key={recipient.id}
                          className={`recipient-option ${
                            isSelected ? "selected" : ""
                          }`}
                          onClick={() =>
                            isSelected
                              ? handleRecipientRemove(recipient.id)
                              : handleRecipientSelect(recipient)
                          }
                        >
                          <div className="recipient-details">
                            <div className="recipient-name">
                              {getRecipientDisplayName(recipient)}
                            </div>
                            <div className="recipient-email">
                              {getRecipientDisplayEmail(recipient)}
                            </div>
                          </div>
                          {isSelected && (
                            <div className="selected-indicator">
                              {t("consent.create.selectedIndicator")}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  className="button secondary"
                  onClick={() => setShowRecipientModal(false)}
                >
                  {t("consent.create.modal.close")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
