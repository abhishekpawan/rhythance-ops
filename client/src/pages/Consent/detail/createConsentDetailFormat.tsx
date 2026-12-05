import { formatConsentDate } from "../consentDates";
import { CheckCircle, Clock, XCircle } from "lucide-react";
import type { useConsentDetailState } from "./useConsentDetailState";

export function createConsentDetailFormat(
  ctx: ReturnType<typeof useConsentDetailState>
) {
  const { t } = ctx;
  const formatDate = (dateString?: string): string =>
    formatConsentDate(dateString, t("consent.common.notAvailable"));

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle size={16} className="status-icon completed" />;
      case "pending":
        return <Clock size={16} className="status-icon pending" />;
      case "expired":
        return <XCircle size={16} className="status-icon expired" />;
      default:
        return <Clock size={16} className="status-icon" />;
    }
  };

  const getTypeDisplay = (type: string): string => {
    return type === "client"
      ? t("consent.filters.client")
      : t("consent.filters.jobseeker");
  };

  return { formatDate, getStatusIcon, getTypeDisplay };
}
