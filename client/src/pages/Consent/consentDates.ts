import {
  formatCalendarDate,
  formatDateTimeCanada,
} from "../../utils/dateUtils";

/**
 * The date format of the staff screens (the document list and the records of one document): a date with a time as a
 * short Canadian date, a plain date as a calendar date, and `emptyText` (already translated) when there is none.
 */
export function formatConsentDate(
  dateString: string | undefined,
  emptyText: string
): string {
  if (!dateString) return emptyText;
  if (dateString.includes("T")) {
    return formatDateTimeCanada(dateString, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }
  return formatCalendarDate(dateString);
}

/**
 * The date format of the public consent pages (the signing page and the jobseeker's onboarding page): the long
 * English form with the time, for example "November 1, 2026 at 10:00 AM"; a text that is not a date is shown as it is.
 */
export function createConsentSigningFormat() {
  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  return { formatDate };
}
