import { EmptyState } from "../../../components/EmptyState";
import { positionOptionLabel } from "../../../utils/positionDisplay";
import { SkeletonCard } from "./SkeletonCard";
import {
  Briefcase,
  Building,
  MapPin,
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { useProfileState } from "./useProfileState";
import type { createProfileRenderHelpers } from "./createProfileRenderHelpers";
import type { useProfilePositions } from "./useProfilePositions";
import type { createProfileStatusHandlers } from "./createProfileStatusHandlers";

export function ProfilePositions(
  props: Pick<
    ReturnType<typeof useProfileState>,
    | "t"
    | "positionsLoading"
    | "positionsPagination"
    | "positionsError"
    | "assignments"
  > &
    Pick<
      ReturnType<typeof createProfileRenderHelpers>,
      "displayName" | "getStatusBadgeClass" | "getStatusText" | "formatDuration"
    > &
    Pick<ReturnType<typeof useProfilePositions>, "handlePositionsPageChange"> &
    Pick<ReturnType<typeof createProfileStatusHandlers>, "formatDate">
) {
  const {
    assignments,
    displayName,
    formatDate,
    formatDuration,
    getStatusBadgeClass,
    getStatusText,
    handlePositionsPageChange,
    positionsError,
    positionsLoading,
    positionsPagination,
    t,
  } = props;
  return (
    <>
      {/* Jobseeker Positions Section */}
      <section className="" style={{ marginTop: 40 }}>
        <h2 className="section-title">
          {t("jobSeekerProfile.positions", { name: displayName })}
        </h2>
        <div className="jsp-positions-content">
          {positionsLoading ? (
            <div className="jsp-positions-list">
              {Array.from(
                { length: positionsPagination.itemsPerPage },
                (_, index) => (
                  <SkeletonCard key={index} />
                )
              )}
            </div>
          ) : positionsError ? (
            <div className="error-container">
              <p className="error-message">{positionsError}</p>
              <button
                className="button primary"
                onClick={() => handlePositionsPageChange(1)}
              >
                {t("jobSeekerProfile.tryAgain")}
              </button>
            </div>
          ) : (
            <div className="jsp-positions-list">
              {assignments.length === 0 ? (
                <EmptyState
                  className="jsp-empty-state"
                  icon={<Briefcase size={48} className="jsp-empty-icon" />}
                  title={t("jobSeekerProfile.noPositionsFound")}
                  description={t("jobSeekerProfile.noPositionsMessage")}
                />
              ) : (
                assignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className="jsp-position-card"
                    data-status={(() => {
                      const statusMap = {
                        active: "current",
                        completed: "past",
                        upcoming: "future",
                      };
                      return (
                        statusMap[
                          assignment.status as keyof typeof statusMap
                        ] || assignment.status
                      );
                    })()}
                  >
                    <div className="jsp-position-header">
                      <div className="jsp-position-title-section">
                        <h3 className="jsp-position-title">
                          {assignment.position?.title}
                        </h3>
                        <div className="jsp-position-code">
                          {assignment.position?.positionCode}
                        </div>
                      </div>
                      <div className={getStatusBadgeClass(assignment)}>
                        {getStatusText(assignment)}
                      </div>
                    </div>
                    <div className="jsp-position-details">
                      <div className="jsp-detail-row">
                        <Building size={16} />
                        <span>{assignment.position?.clientName}</span>
                      </div>
                      <div className="jsp-detail-row">
                        <MapPin size={16} />
                        <span>
                          {assignment.position?.city},{" "}
                          {assignment.position?.province}
                        </span>
                      </div>
                      {assignment.position?.startDate && (
                        <div className="jsp-detail-row">
                          <Calendar size={16} />
                          <span>
                            {t("jobSeekerProfile.positionPeriod", {
                              startDate: formatDate(
                                assignment.position.startDate,
                                false
                              ),
                              endDate: assignment.position.endDate
                                ? formatDate(assignment.position.endDate, false)
                                : "",
                            })}
                          </span>
                        </div>
                      )}
                      <div className="jsp-detail-row">
                        <Clock size={16} />
                        <span>
                          {t("jobSeekerProfile.duration", {
                            duration: formatDuration(
                              assignment.startDate,
                              assignment.endDate
                            ),
                          })}
                        </span>
                      </div>
                    </div>
                    <div className="jsp-position-meta">
                      <div className="jsp-meta-tags">
                        <span className="jsp-tag employment-type">
                          {positionOptionLabel(
                            assignment.position?.employmentType,
                            t
                          )}
                        </span>
                        {assignment.position?.employmentTerm && (
                          <span className="jsp-tag employment-term">
                            {positionOptionLabel(
                              assignment.position.employmentTerm,
                              t
                            )}
                          </span>
                        )}
                        <span className="jsp-tag position-category">
                          {positionOptionLabel(
                            assignment.position?.positionCategory,
                            t
                          )}
                        </span>
                        <span className="jsp-tag experience">
                          {positionOptionLabel(
                            assignment.position?.experience,
                            t
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
          {/* Pagination Controls */}
          {!positionsLoading && positionsPagination.totalPages > 1 && (
            <div className="jsp-pagination-controls bottom">
              <div className="jsp-pagination-info">
                <span className="jsp-pagination-text">
                  {t("jobSeekerProfile.paginationInfo", {
                    currentPage: positionsPagination.currentPage,
                    totalPages: positionsPagination.totalPages,
                  })}
                </span>
              </div>
              <div className="jsp-pagination-buttons">
                <button
                  className="jsp-pagination-btn prev"
                  onClick={() =>
                    handlePositionsPageChange(
                      positionsPagination.currentPage - 1
                    )
                  }
                  disabled={positionsPagination.currentPage === 1}
                  title={t("jobSeekerProfile.previousPage")}
                  aria-label={t("jobSeekerProfile.previousPage")}
                >
                  <ChevronLeft size={16} />
                  <span>{t("jobSeekerProfile.previous")}</span>
                </button>
                <div className="jsp-page-numbers">
                  {Array.from(
                    { length: Math.min(5, positionsPagination.totalPages) },
                    (_, i) => {
                      let pageNum;
                      if (positionsPagination.totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (positionsPagination.currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (
                        positionsPagination.currentPage >=
                        positionsPagination.totalPages - 2
                      ) {
                        pageNum = positionsPagination.totalPages - 4 + i;
                      } else {
                        pageNum = positionsPagination.currentPage - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          className={`jsp-page-number-btn ${
                            pageNum === positionsPagination.currentPage
                              ? "active"
                              : ""
                          }`}
                          onClick={() => handlePositionsPageChange(pageNum)}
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
                    handlePositionsPageChange(
                      positionsPagination.currentPage + 1
                    )
                  }
                  disabled={
                    positionsPagination.currentPage ===
                    positionsPagination.totalPages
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
