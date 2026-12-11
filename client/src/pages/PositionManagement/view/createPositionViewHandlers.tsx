import { parseCalendarParts } from "../../../utils/dateUtils";
import { documentsRequiredLabel } from "../../../utils/positionDisplay";
import { positionDay, positionMoment } from "../positionDates";
import type { usePositionViewState } from "./usePositionViewState";

export function createPositionViewHandlers(
  ctx: ReturnType<typeof usePositionViewState>
) {
  const { id, language, navigate, setShowEditConfirmation, t } = ctx;
  const handleNavigateBack = () => {
    navigate("/position-management");
  };

  const handleNavigateToMatching = () => {
    navigate(`/position-matching?positionId=${id}`);
  };

  const confirmEditPosition = () => {
    setShowEditConfirmation(true);
  };

  // Format date with type checking
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return t("positionManagement.nA");
    if (dateString.includes("T")) {
      return positionMoment(dateString, language, t("positionManagement.nA"));
    }
    return positionDay(dateString, language, t("positionManagement.nA"));
  };

  // Format date range to show duration
  const formatDateRange = (
    startDate?: string | null,
    endDate?: string | null
  ) => {
    if (!startDate) return t("positionManagement.nA");

    const formattedStart = positionDay(startDate, language);

    if (!endDate)
      return `${formattedStart} (${t("positionManagement.ongoing")})`;

    const formattedEnd = positionDay(endDate, language);

    // Calculate duration in days
    const startParts = parseCalendarParts(startDate);
    const endParts = parseCalendarParts(endDate);
    const start = startParts
      ? new Date(startParts.year, startParts.month - 1, startParts.day)
      : new Date();
    const end = endParts
      ? new Date(endParts.year, endParts.month - 1, endParts.day)
      : new Date();
    const durationDays = Math.max(
      0,
      Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    );

    return `${formattedStart} ${t("positionManagement.to")} ${formattedEnd} (${durationDays} ${t("positionManagement.days")})`;
  };

  const renderDetailItem = (
    label: string,
    value?: string | number | boolean | null | object
  ) => {
    let displayValue;

    if (value === null || value === undefined || value === "") {
      displayValue = t("positionManagement.nA");
    } else if (typeof value === "boolean") {
      displayValue = value
        ? t("positionManagement.yes")
        : t("positionManagement.no");
    } else if (typeof value === "object") {
      // the one object shown here is the documents required; the label is not compared (the French page has its own)
      displayValue = Array.isArray(value)
        ? JSON.stringify(value)
        : documentsRequiredLabel(value, t) || t("positionManagement.none");
    } else {
      displayValue = value;
    }

    return (
      <div className="detail-item">
        <p className="detail-label">{label}:</p>
        <p className="detail-value">{displayValue}</p>
      </div>
    );
  };

  return {
    handleNavigateBack,
    handleNavigateToMatching,
    confirmEditPosition,
    formatDate,
    formatDateRange,
    renderDetailItem,
  };
}
