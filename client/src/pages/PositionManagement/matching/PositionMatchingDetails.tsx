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
import { positionOptionLabel } from "../../../utils/positionDisplay";
import { positionDay, positionMoment } from "../positionDates";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function PositionMatchingDetails(
  props: Pick<ReturnType<typeof usePositionMatchingState>, "t" | "language"> & {
    selectedPosition: NonNullable<
      ReturnType<typeof usePositionMatchingState>["selectedPosition"]
    >;
  }
) {
  const { language, selectedPosition, t } = props;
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
                  {positionDay(selectedPosition.startDate, language)}
                </span>
              </div>
            )}
            {selectedPosition.createdAt && (
              <div className="meta-row">
                <Clock size={14} />
                <span>
                  <strong>{t("positionMatching.details.created")}:</strong>{" "}
                  {positionMoment(selectedPosition.createdAt, language)}
                </span>
              </div>
            )}
          </div>
          <div className="meta-group">
            <div className="meta-row">
              <BriefcaseIcon size={14} />
              <span>
                <strong>{t("positionMatching.details.employment")}:</strong>{" "}
                {positionOptionLabel(selectedPosition.employmentTerm, t)} /{" "}
                {positionOptionLabel(selectedPosition.employmentType, t)}
              </span>
            </div>
            {selectedPosition.positionCategory && (
              <div className="meta-row">
                <Shield size={14} />
                <span>
                  <strong>{t("positionMatching.details.category")}:</strong>{" "}
                  {positionOptionLabel(selectedPosition.positionCategory, t)}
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
                  {positionOptionLabel(selectedPosition.experience, t)}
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
                  {positionDay(selectedPosition.endDate, language)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
