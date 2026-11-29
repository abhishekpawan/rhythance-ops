import { ClientData } from "../../../services/api/client";

export function createValueHelpers() {
  // Helper function to get a value with proper type handling
  const getFieldValue = (
    obj: ClientData | null,
    key: keyof ClientData
  ): string | number | boolean | null | undefined => {
    if (!obj) return null;
    const value = obj[key];

    // Handle complex object types by returning null
    if (typeof value === "object" && value !== null) {
      return null;
    }

    return value as string | number | boolean | null | undefined;
  };

  // Format date with type checking
  const formatDate = (
    dateString?: string | number | boolean | null | undefined
  ) => {
    if (!dateString || typeof dateString !== "string") return "N/A";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch (e) {
      return dateString;
    }
  };

  // Function to decode HTML entities
  const decodeHtmlEntities = (text: string): string => {
    const textArea = document.createElement("textarea");
    textArea.innerHTML = text;
    return textArea.value;
  };

  // Format date for consent records
  const formatConsentDate = (dateString?: string) => {
    if (!dateString) return "N/A";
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
