import {
  Building2,
  Hash,
  MapPin,
  Users,
  Calendar,
  Clock,
  BriefcaseIcon,
  Shield,
  Award,
  Eye,
} from "lucide-react";
import {
  formatCalendarDate,
  formatDateTimeCanada,
} from "../../../utils/dateUtils";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function PositionMatchingDetails(
  props: Pick<ReturnType<typeof usePositionMatchingState>, "t"> & {
    selectedPosition: NonNullable<
      ReturnType<typeof usePositionMatchingState>["selectedPosition"]
    >;
  }
) {
  const { selectedPosition, t } = props;
  return (
    <>
      {/* Position Details */}
      <div className="position-details">
        <h3>{selectedPosition.title}</h3>
        <div className="position-meta">
          <div className="meta-group">
            <div className="meta-row">
              <Building2 size={14} />
              <span>
                <strong>{t("positionMatching.details.client")}:</strong>{" "}
                {selectedPosition.clientName ||
                  t("positionMatching.unknownClient")}
              </span>
            </div>
            <div className="meta-row">
              <Hash size={14} />
              <span>
                <strong>{t("positionMatching.details.code")}:</strong>{" "}
                {selectedPosition.positionCode ||
                  t("positionMatching.notSpecified")}
              </span>
            </div>
            <div className="meta-row">
              <MapPin size={14} />
              <span>
                <strong>{t("positionMatching.details.location")}:</strong>{" "}
                {selectedPosition.city}, {selectedPosition.province}
              </span>
            </div>
            <div className="meta-row">
              <Users size={14} />
              <span>
                <strong>{t("positionMatching.details.positions")}:</strong>{" "}
                {t("positionMatching.details.positionsAvailable", {
                  count: selectedPosition.numberOfPositions || 0,
                })}
              </span>
            </div>
            {selectedPosition.startDate && (
              <div className="meta-row">
                <Calendar size={14} />
                <span>
                  <strong>{t("positionMatching.details.startDate")}:</strong>{" "}
                  {formatCalendarDate(selectedPosition.startDate)}
                </span>
              </div>
            )}
            {selectedPosition.createdAt && (
              <div className="meta-row">
                <Clock size={14} />
                <span>
                  <strong>{t("positionMatching.details.created")}:</strong>{" "}
                  {formatDateTimeCanada(selectedPosition.createdAt)}
                </span>
              </div>
            )}
          </div>
          <div className="meta-group">
            <div className="meta-row">
              <BriefcaseIcon size={14} />
              <span>
                <strong>{t("positionMatching.details.employment")}:</strong>{" "}
                {selectedPosition.employmentTerm} /{" "}
                {selectedPosition.employmentType}
              </span>
            </div>
            {selectedPosition.positionCategory && (
              <div className="meta-row">
                <Shield size={14} />
                <span>
                  <strong>{t("positionMatching.details.category")}:</strong>{" "}
                  {selectedPosition.positionCategory}
                </span>
              </div>
            )}
            {selectedPosition.experience && (
              <div className="meta-row">
                <Award size={14} />
                <span>
                  <strong>
                    {t("positionMatching.details.experienceRequired")}:
                  </strong>{" "}
                  {selectedPosition.experience}
                </span>
              </div>
            )}
            <div className="meta-row">
              <Eye size={14} />
              <span>
                <strong>{t("positionMatching.details.jobPortal")}:</strong>{" "}
                {selectedPosition.showOnJobPortal
                  ? t("positionMatching.details.visible")
                  : t("positionMatching.details.hidden")}
              </span>
            </div>
            {selectedPosition.endDate && (
              <div className="meta-row">
                <Calendar size={14} />
                <span>
                  <strong>{t("positionMatching.details.endDate")}:</strong>{" "}
                  {formatCalendarDate(selectedPosition.endDate)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
