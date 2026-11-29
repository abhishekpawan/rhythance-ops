import { clientFieldValue } from "../clientFieldValue";
import { decodeHtmlEntities } from "../clientFormData";

export function createValueHelpers(t: (key: string) => string) {
  // The value of a field, with proper type handling (one function for the list and the view)
  const getFieldValue = clientFieldValue;

  // Format date with type checking
  const formatDate = (
    dateString?: string | number | boolean | null | undefined
  ) => {
    if (!dateString || typeof dateString !== "string")
      return t("common.notAvailable");
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch (e) {
      return dateString;
    }
  };

  // Format date for consent records
  const formatConsentDate = (dateString?: string) => {
    if (!dateString) return t("common.notAvailable");
    try {
      const date = new Date(dateString);
      return date.toLocaleString("en-CA", {
        timeZone: "America/Toronto",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    } catch (e) {
      return dateString;
    }
  };

  return { getFieldValue, formatDate, decodeHtmlEntities, formatConsentDate };
}
