import { ConsentDocument } from "../../../services/api/consent";
import {
  formatDateTimeCanada,
  formatCalendarDate,
} from "../../../utils/dateUtils";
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
      return "N/A";
    }

    if (typeof value === "string") {
      return value;
    }

    return String(value);
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return "N/A";
    if (dateString.includes("T")) {
      return formatDateTimeCanada(dateString, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
    return formatCalendarDate(dateString);
  };

  const getUploaderName = (document: ConsentDocument): string => {
    if (document.uploader?.name && document.uploader?.email) {
      return document.uploader?.name + " - " + document.uploader?.email;
    }

    return "Unknown";
  };

  const getRecipientTypeDisplay = (
    document: ConsentDocument
  ): { text: string; icon: JSX.Element } => {
    switch (document.recipientType) {
      case "client":
        return { text: "Client", icon: <Building2 size={14} /> };
      case "jobseeker_profile":
        return { text: "Jobseeker", icon: <UserCircle size={14} /> };
      default:
        return { text: "Unknown", icon: <User size={14} /> };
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
