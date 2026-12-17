import { EmptyState } from "../../../components/EmptyState";
import { positionOptionLabel } from "../../../utils/positionDisplay";
import { Briefcase, Building, MapPin, Calendar, Clock } from "lucide-react";
import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";
import type { createJobSeekerPositionsSkeletons } from "./createJobSeekerPositionsSkeletons";
import type { createJobSeekerPositionsHelpers } from "./createJobSeekerPositionsHelpers";

export function PositionsList(
  props: Pick<
    ReturnType<typeof useJobSeekerPositionsState>,
    "loading" | "ITEMS_PER_PAGE" | "assignments" | "t" | "activeTab"
  > &
    Pick<ReturnType<typeof createJobSeekerPositionsSkeletons>, "SkeletonCard"> &
    Pick<
      ReturnType<typeof createJobSeekerPositionsHelpers>,
      "getStatusBadgeClass" | "getStatusText" | "formatDate" | "formatDuration"
    >
) {
  const {
    ITEMS_PER_PAGE,
    SkeletonCard,
    activeTab,
    assignments,
    formatDate,
    formatDuration,
    getStatusBadgeClass,
    getStatusText,
    loading,
    t,
  } = props;
  return (
    <>
      {/* Positions List */}
      {loading ? (
        <div className="jsp-positions-list">
          {Array.from({ length: ITEMS_PER_PAGE }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : (
        <div className="jsp-positions-list">
          {assignments.length === 0 ? (
            <EmptyState
              className="jsp-empty-state"
              icon={<Briefcase size={48} className="jsp-empty-icon" />}
              title={t("jobSeekerPositions.emptyState.noPositionsFound")}
              description={
                activeTab === "all"
                  ? t("jobSeekerPositions.emptyState.noAssignments")
                  : t("jobSeekerPositions.emptyState.noTabPositions", {
                      status: activeTab,
                    })
              }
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
                    statusMap[assignment.status as keyof typeof statusMap] ||
                    assignment.status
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
                        {t("jobSeekerPositions.positionDetails.positionPeriod")}
                        : {formatDate(assignment.position.startDate)}
                        {assignment.position.endDate &&
                          ` - ${formatDate(assignment.position.endDate)}`}
                      </span>
                    </div>
                  )}

                  <div className="jsp-detail-row">
                    <Clock size={16} />
                    <span>
                      {t("jobSeekerPositions.positionDetails.duration")}:{" "}
                      {formatDuration(assignment.startDate, assignment.endDate)}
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
                      {positionOptionLabel(assignment.position?.experience, t)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </>
  );
}
