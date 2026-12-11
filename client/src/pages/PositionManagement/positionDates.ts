import type { Language } from "../../contexts/language/language-provider";
import {
  formatCalendarDate,
  formatDateTimeCanada,
} from "../../utils/dateUtils";

/** A calendar day (a start date, an end date) written in the page's language: "Sep 1, 2026", "1 sept. 2026". */
export function positionDay(
  date: string | null | undefined,
  language: Language,
  fallback = "N/A"
): string {
  return formatCalendarDate(date, "short", fallback, language);
}

/** A moment (created, updated) in Canada Eastern Time, written in the page's language (French uses the 24-hour clock). */
export function positionMoment(
  timestamp: string | Date | null | undefined,
  language: Language,
  fallback = "N/A"
): string {
  return formatDateTimeCanada(
    timestamp,
    { hour12: language !== "fr" },
    fallback,
    language === "fr" ? "fr-CA" : "en-CA"
  );
}
