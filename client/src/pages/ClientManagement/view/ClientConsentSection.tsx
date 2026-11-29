import {
  FileCheck,
  Calendar,
  CheckCircle,
  User,
  Clock,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { createViewData } from "./createViewData";
import type { useClientViewState } from "./useClientViewState";
import type { createViewRenderers } from "./createViewRenderers";
import type { createViewActions } from "./createViewActions";
import type { createValueHelpers } from "./createValueHelpers";
import type { useClientViewHooks } from "./useClientViewHooks";
import { useLanguage } from "../../../contexts/language/language-provider";

export function ClientConsentSection(
  props: Pick<ReturnType<typeof createViewData>, "companyName"> &
    Pick<
      ReturnType<typeof useClientViewState>,
      "consentLoading" | "consentPagination" | "consentError" | "consentRecords"
    > &
    Pick<ReturnType<typeof createViewRenderers>, "SkeletonCard"> &
    Pick<ReturnType<typeof createViewActions>, "handleConsentPageChange"> &
    Pick<ReturnType<typeof createValueHelpers>, "formatConsentDate"> &
    Pick<ReturnType<typeof useClientViewHooks>, "navigate">
) {
  const {
    SkeletonCard,
    companyName,
    consentError,
    consentLoading,
    consentPagination,
    consentRecords,
    formatConsentDate,
    handleConsentPageChange,
    navigate,
  } = props;
  const { t } = useLanguage();
  // the status as a word in the person's language (the three the server uses); anything else is shown as it came
  const statusWord = (status: string) =>
    ["pending", "completed", "expired"].includes(status)
      ? t(`clientManagement.view.consent.statuses.${status}`)
      : status;
  return (
    <>
      {/* Consent Records Section */}
      <section className="" style={{ marginTop: 40 }}>
        <h2 className="section-title">
          {t("clientManagement.view.consent.heading", {
            name: String(companyName),
          })}
        </h2>
        <div className="jsp-consent-content">
          {consentLoading ? (
            <div className="jsp-consent-list">
              {Array.from(
                { length: consentPagination.itemsPerPage },
                (_, index) => (
                  <SkeletonCard key={index} />
                )
              )}
            </div>
          ) : consentError ? (
            <div className="error-container">
              <p className="error-message">{consentError}</p>
              <button
                className="button primary"
                onClick={() => handleConsentPageChange(1)}
              >
                {t("buttons.tryAgain")}
              </button>
            </div>
          ) : (
            <div className="jsp-consent-list">
              {consentRecords.length === 0 ? (
                <div className="jsp-empty-state">
                  <FileCheck size={48} className="jsp-empty-icon" />
                  <h3>{t("clientManagement.view.consent.noneTitle")}</h3>
                  <p>{t("clientManagement.view.consent.noneText")}</p>
                </div>
              ) : (
                consentRecords.map((record) => (
                  <div
                    key={record.id}
                    className="jsp-consent-card"
                    data-status={record.status}
                  >
                    <div className="jsp-consent-header">
                      <div className="jsp-consent-title-section">
                        <h3 className="jsp-consent-title">
                          {record.consent_documents.file_name}
                        </h3>
                        <div className="jsp-consent-code">
                          {t("clientManagement.view.consent.version", {
                            version: record.consent_documents.version,
                          })}
                        </div>
                      </div>
                      <div className={`jsp-status-badge ${record.status}`}>
                        {statusWord(record.status).charAt(0).toUpperCase() +
                          statusWord(record.status).slice(1)}
                      </div>
                    </div>
                    <div className="jsp-consent-details">
                      <div className="jsp-detail-row">
                        <Calendar size={16} />
                        <span>
                          {t("clientManagement.view.consent.sent", {
                            date: formatConsentDate(record.sent_at),
                          })}
                        </span>
                      </div>
                      {record.completed_at && (
                        <div className="jsp-detail-row">
                          <CheckCircle size={16} />
                          <span>
                            {t("clientManagement.view.consent.completed", {
                              date: formatConsentDate(record.completed_at),
                            })}
                          </span>
                        </div>
                      )}
                      {record.consented_name && (
                        <div className="jsp-detail-row">
                          <User size={16} />
                          <span>
                            {t("clientManagement.view.consent.consentedName", {
                              name: record.consented_name,
                            })}
                          </span>
                        </div>
                      )}
                      <div className="jsp-detail-row">
                        <Clock size={16} />
                        <span>
                          {t("clientManagement.view.consent.status", {
                            status: statusWord(record.status),
                          })}
                        </span>
                      </div>
                    </div>
                    <div className="jsp-consent-actions">
                      <button
                        className="button primary"
                        onClick={() =>
                          navigate(`/consent-dashboard/${record.document_id}`)
                        }
                      >
                        <Eye size={16} />
                        {t("clientManagement.view.consent.viewRecord")}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
          {/* Consent Pagination Controls */}
          {!consentLoading && consentPagination.totalPages > 1 && (
            <div className="jsp-pagination-controls bottom">
              <div className="jsp-pagination-info">
                <span className="jsp-pagination-text">
                  {t("clientManagement.view.consent.pageOf", {
                    page: consentPagination.currentPage,
                    total: consentPagination.totalPages,
                  })}
                </span>
              </div>
              <div className="jsp-pagination-buttons">
                <button
                  className="jsp-pagination-btn prev"
                  onClick={() =>
                    handleConsentPageChange(consentPagination.currentPage - 1)
                  }
                  disabled={consentPagination.currentPage === 1}
                  title={t("clientManagement.view.consent.previousPage")}
                  aria-label={t("clientManagement.view.consent.previousPage")}
                >
                  <ChevronLeft size={16} />
                  <span>{t("pagination.previous")}</span>
                </button>
                <div className="jsp-page-numbers">
                  {Array.from(
                    { length: Math.min(5, consentPagination.totalPages) },
                    (_, i) => {
                      let pageNum;
                      if (consentPagination.totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (consentPagination.currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (
                        consentPagination.currentPage >=
                        consentPagination.totalPages - 2
                      ) {
                        pageNum = consentPagination.totalPages - 4 + i;
                      } else {
                        pageNum = consentPagination.currentPage - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          className={`jsp-page-number-btn ${pageNum === consentPagination.currentPage ? "active" : ""}`}
                          onClick={() => handleConsentPageChange(pageNum)}
                          aria-label={t("pagination.goToPage", {
                            page: pageNum,
                          })}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                  )}
                </div>
                <button
                  className="jsp-pagination-btn next"
                  onClick={() =>
                    handleConsentPageChange(consentPagination.currentPage + 1)
                  }
                  disabled={
                    consentPagination.currentPage ===
                    consentPagination.totalPages
                  }
                  title={t("clientManagement.view.consent.nextPage")}
                  aria-label={t("clientManagement.view.consent.nextPage")}
                >
                  <span>{t("pagination.next")}</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
