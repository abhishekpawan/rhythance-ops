import {
  formatDateTimeCanada,
  formatCalendarDate,
  parseCalendarParts,
} from "../../../utils/dateUtils";
import type { usePositionViewState } from "./usePositionViewState";

export function createPositionViewHandlers(
  ctx: ReturnType<typeof usePositionViewState>
) {
  const { id, navigate, setShowEditConfirmation, t } = ctx;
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
    if (!dateString) return "N/A";
    if (dateString.includes("T")) {
      return formatDateTimeCanada(dateString);
    }
    return formatCalendarDate(dateString);
  };

  // Format date range to show duration
  const formatDateRange = (
    startDate?: string | null,
    endDate?: string | null
  ) => {
    if (!startDate) return t("positionManagement.nA");

    const formattedStart = formatCalendarDate(startDate);

    if (!endDate)
      return `${formattedStart} (${t("positionManagement.ongoing")})`;

    const formattedEnd = formatCalendarDate(endDate);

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

    return `${formattedStart} to ${formattedEnd} (${durationDays} ${t("positionManagement.days")})`;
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
      // Handle documents required object
      if (label === "Documents Required" && value) {
        const documents = Object.entries(value)
          .filter(([, isRequired]) => isRequired)
          .map(([doc]) => formatDocumentName(doc))
          .join(", ");
        displayValue = documents || t("positionManagement.none");
      } else {
        displayValue = JSON.stringify(value);
      }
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

  // Format document names for better display
  const formatDocumentName = (docKey: string) => {
    // Convert camelCase to space-separated words
    return docKey
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase());
  };

  return {
    handleNavigateBack,
    handleNavigateToMatching,
    confirmEditPosition,
    formatDate,
    formatDateRange,
    renderDetailItem,
    formatDocumentName,
  };
}
