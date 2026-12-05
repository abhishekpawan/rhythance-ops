import { dateLocale } from "../../components/dashboard/utils";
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
 * The date format of the public consent pages (the signing page and the jobseeker's onboarding page): the long form
 * with the time in the page's language ("November 1, 2026 at 10:00 AM", in French "1 novembre 2026 à 10:00"); a text
 * that is not a date is shown as it is.
 */
export function createConsentSigningFormat(language: string) {
  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString(dateLocale(language), {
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

/**
 * The date of a document or a template in the pickers and the template list: the browser's own format in English
 * (as it always was) and the French Canadian format in French.
 */
export const formatConsentListDate = (dateString: string, language: string) =>
  new Date(dateString).toLocaleDateString(
    language === "fr" ? dateLocale(language) : undefined
  );
