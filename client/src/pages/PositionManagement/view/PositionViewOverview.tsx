import { Briefcase, Users, User, Mail, Phone } from "lucide-react";
import { StatusBadge } from "../../../components/StatusBadge";
import type { createPositionViewTitle } from "./createPositionViewTitle";
import type { createPositionViewHandlers } from "./createPositionViewHandlers";
import type { usePositionViewState } from "./usePositionViewState";

export function PositionViewOverview(
  props: Pick<ReturnType<typeof createPositionViewTitle>, "positionTitle"> &
    Pick<
      ReturnType<typeof createPositionViewHandlers>,
      | "renderDetailItem"
      | "formatDateRange"
      | "formatDate"
      | "handleNavigateToMatching"
    > &
    Pick<
      ReturnType<typeof usePositionViewState>,
      "t" | "assignedJobseekers" | "assignedJobseekersLoading"
    > & {
      position: NonNullable<
        ReturnType<typeof usePositionViewState>["position"]
      >;
    }
) {
  const {
    assignedJobseekers,
    assignedJobseekersLoading,
    formatDate,
    formatDateRange,
    handleNavigateToMatching,
    position,
    positionTitle,
    renderDetailItem,
    t,
  } = props;
  return (
    <>
      <div className="client-overview section-card">
        <div className="client-banner"></div>

        <div className="client-details">
          <div className="client-avatar">
            <Briefcase size={40} />
          </div>
          <div className="client-info-header">
            <div className="position-basic-info">
              <h1 className="client-name">{positionTitle}</h1>
              {renderDetailItem(t("common.client"), position.clientName)}
              {renderDetailItem(
                t("positionManagement.positionId"),
                position.positionCode
              )}
              {renderDetailItem(
                t("positionManagement.duration"),
                formatDateRange(position.startDate, position.endDate)
              )}
              {renderDetailItem(
                t("positionManagement.created"),
                formatDate(position.createdAt)
              )}
              {renderDetailItem(
                t("positionManagement.updated"),
                formatDate(position.updatedAt)
              )}
            </div>

            <div className="position-assignment-info">
              <div className="assignment-summary">
                <h3 className="assignment-title">
                  <Users size={20} />
                  {t("positionManagement.positionAssignment")}
                </h3>
                <div className="jsp-status-tabs">
                  <div className="jsp-tab active">
                    {t("positionManagement.totalPositions")}:
                    <span className="jsp-count">
                      {position.numberOfPositions || 0}
                    </span>
                  </div>
                  <div className="jsp-tab active">
                    {t("positionManagement.assigned")}:
                    <span className="jsp-count">
                      {assignedJobseekers.length}
                    </span>
                  </div>
                  <div className="jsp-tab active">
                    {t("positionManagement.available")}:
                    <span className="jsp-count">
                      {Math.max(
                        0,
                        (position.numberOfPositions || 0) -
                          assignedJobseekers.length
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="assigned-jobseekers">
                <h4 className="jobseekers-title">
                  {t("positionManagement.assignedJobseekers")}
                </h4>
                {assignedJobseekersLoading ? (
                  <div className="loading-jobseekers">
                    <div className="loading-spinner small"></div>
                    <span>{t("positionManagement.loadingAssignments")}</span>
                  </div>
                ) : assignedJobseekers.length === 0 ? (
                  <div className="no-assignments">
                    <User size={24} className="empty-icon" />
                    <p>{t("positionManagement.noJobseekersAssigned")}</p>
                  </div>
                ) : (
                  <div className="jobseekers-list">
                    {assignedJobseekers.map((jobseeker) => (
                      <div
                        key={jobseeker.id}
                        className={`jobseeker-card ${jobseeker.isInactive ? "inactive-row" : ""}`}
                      >
                        <div className="jobseeker-details">
                          <p className="jobseeker-name">
                            {jobseeker.name}
                            {jobseeker.isInactive && (
                              <StatusBadge
                                variant="plain"
                                baseClass="inactive-badge"
                                tone="inactive-badge-sm"
                                label={t("status.inactive")}
                              />
                            )}
                          </p>
                          <div className="jobseeker-contact">
                            <span className="contact-item">
                              <Mail size={12} />
                              {jobseeker.email}
                            </span>
                            {jobseeker.mobile && (
                              <span className="contact-item">
                                <Phone size={12} />
                                {jobseeker.mobile}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                className="button primary manage-assignment-btn"
                onClick={handleNavigateToMatching}
              >
                <Users size={16} />
                {t("positionManagement.managePositionAssignment")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
