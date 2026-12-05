import { ConsentDocument } from "../../../services/api/consent";
import { formatConsentDate } from "../consentDates";
import { Building2, UserCircle, User } from "lucide-react";
import type { useConsentListState } from "./useConsentListState";

export function createConsentListDisplay(
  ctx: ReturnType<typeof useConsentListState>
) {
  const { t } = ctx;
  const getFieldValue = (
    document: ConsentDocument,
    field: keyof ConsentDocument
  ): string => {
    const value = document[field];

    if (value === null || value === undefined) {
      return t("consent.common.notAvailable");
    }

    if (typeof value === "string") {
      return value;
    }

    return String(value);
  };

  const formatDate = (dateString: string): string =>
    formatConsentDate(dateString, t("consent.common.notAvailable"));

  const getUploaderName = (document: ConsentDocument): string => {
    if (document.uploader?.name && document.uploader?.email) {
      return document.uploader?.name + " - " + document.uploader?.email;
    }

    return t("consent.common.unknown");
  };

  const getRecipientTypeDisplay = (
    document: ConsentDocument
  ): { text: string; icon: JSX.Element } => {
    switch (document.recipientType) {
      case "client":
        return {
          text: t("consent.filters.client"),
          icon: <Building2 size={14} />,
        };
      case "jobseeker_profile":
        return {
          text: t("consent.filters.jobseeker"),
          icon: <UserCircle size={14} />,
        };
      default:
        return { text: t("consent.common.unknown"), icon: <User size={14} /> };
    }
  };

  const getConsentModeDisplay = (document: ConsentDocument): string => {
    return document.consentMode === "autofill"
      ? t("consent.mode.autofill")
      : t("consent.mode.standard");
  };

  return {
    getFieldValue,
    formatDate,
    getUploaderName,
    getRecipientTypeDisplay,
    getConsentModeDisplay,
  };
}
