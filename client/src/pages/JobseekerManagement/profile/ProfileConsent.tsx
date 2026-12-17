import { EmptyState } from "../../../components/EmptyState";
import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import { SkeletonCard } from "./SkeletonCard";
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
import type { useProfileState } from "./useProfileState";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";
import type { useProfileConsent } from "./useProfileConsent";
import type { createProfileStatusHandlers } from "./createProfileStatusHandlers";

export function ProfileConsent(
  props: Pick<
    ReturnType<typeof useProfileState>,
    | "t"
    | "consentLoading"
    | "consentPagination"
    | "consentError"
    | "consentRecords"
    | "navigate"
  > &
    Pick<ReturnType<typeof createProfileRenderHelpers>, "displayName"> &
    Pick<ReturnType<typeof useProfileConsent>, "handleConsentPageChange"> &
    Pick<ReturnType<typeof createProfileStatusHandlers>, "formatDate">
) {
  const {
    consentError,
    consentLoading,
    consentPagination,
    consentRecords,
    displayName,
    formatDate,
    handleConsentPageChange,
    navigate,
    t,
  } = props;
  return (
    <>
      {/* Consent Records Section */}
      <section className="" style={{ marginTop: 40 }}>
        <h2 className="section-title">
          {t("jobSeekerProfile.digitalConsentRecords", { name: displayName })}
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
                {t("jobSeekerProfile.tryAgain")}
              </button>
            </div>
          ) : (
            <div className="jsp-consent-list">
              {consentRecords.length === 0 ? (
                <EmptyState
                  className="jsp-empty-state"
                  icon={<FileCheck size={48} className="jsp-empty-icon" />}
                  title={t("jobSeekerProfile.noConsentRecords")}
                  description={t("jobSeekerProfile.noConsentMessage")}
                />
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
                      </div>
                      <div className={`jsp-status-badge ${record.status}`}>
                        {jobseekerOptionLabel(
                          "consentStatus",
                          record.status,
                          t
                        )}
                      </div>
                    </div>
                    <div className="jsp-consent-details">
                      <div className="jsp-detail-row">
                        <Calendar size={16} />
                        <span>
                          {t("jobSeekerProfile.consentSent", {
                            date: formatDate(record.sent_at),
                          })}
                        </span>
                      </div>
                      <div className="jsp-detail-row">
                        <CheckCircle size={16} />
                        <span>
                          {t("jobSeekerProfile.consentCompleted", {
                            date: formatDate(record.completed_at),
                          })}
                        </span>
                      </div>
                      <div className="jsp-detail-row">
                        <User size={16} />
                        <span>
                          {t("jobSeekerProfile.consentedName", {
                            name: record.consented_name
                              ? record.consented_name
                              : t("jobSeekerProfile.nA"),
                          })}
                        </span>
                      </div>
                      <div className="jsp-detail-row">
                        <Clock size={16} />
                        <span>
                          {t("jobSeekerProfile.consentStatus", {
                            status: jobseekerOptionLabel(
                              "consentStatus",
                              record.status,
                              t
                            ).toLowerCase(),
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
                        {t("jobSeekerProfile.viewConsentRecord")}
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
                  {t("jobSeekerProfile.paginationInfo", {
                    currentPage: consentPagination.currentPage,
                    totalPages: consentPagination.totalPages,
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
                  title={t("jobSeekerProfile.previousPage")}
                  aria-label={t("jobSeekerProfile.previousPage")}
                >
                  <ChevronLeft size={16} />
                  <span>{t("jobSeekerProfile.previous")}</span>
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
                          className={`jsp-page-number-btn ${
                            pageNum === consentPagination.currentPage
                              ? "active"
                              : ""
                          }`}
                          onClick={() => handleConsentPageChange(pageNum)}
                          aria-label={t("jobSeekerProfile.goToPage", {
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
                  title={t("jobSeekerProfile.nextPage")}
                  aria-label={t("jobSeekerProfile.nextPage")}
                >
                  <span>{t("jobSeekerProfile.next")}</span>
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
