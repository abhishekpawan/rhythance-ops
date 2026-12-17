import type { Language } from "../../contexts/language/language-provider";
import {
  formatCalendarDate,
  formatDateTimeCanada,
} from "../../utils/dateUtils";

/**
 * How the jobseeker screens write a date (inbox 163, 120).
 * - Without a time (`showTime` false: date of birth, SIN and work permit expiry, a position's start and end): a
 *   calendar date, never turned into an instant, so no time zone can move it (a date at midnight UTC printed in Toronto
 *   time is the day before). English shows it as stored (`1990-01-15`); French writes it out (`15 janv. 1990`).
 * - With a time (created, updated, consent sent and completed): the moment in Toronto time, `2026-07-10, 10:00 a.m.`;
 *   French uses `fr-CA` and the 24-hour clock.
 */
export function formatProfileDate(
  value?: string | null,
  showTime: boolean = true,
  language: Language = "en"
): string {
  if (!value) return "N/A";
  if (!showTime)
    return language === "fr"
      ? formatCalendarDate(value, "short", value, "fr")
      : formatCalendarDate(value, "iso", value);
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  return date.toLocaleString(language === "fr" ? "fr-CA" : "en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: language !== "fr",
  });
}

/** A moment of the lists (created) in Canada Eastern Time, in the page's language (French uses the 24-hour clock). */
export function profileMoment(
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

/** A calendar day of the lists (a SIN or work permit expiry) in the page's language: "Sep 1, 2026", "1 sept. 2026". */
export function profileDay(
  date: string | null | undefined,
  language: Language,
  fallback = "N/A"
): string {
  return formatCalendarDate(date, "short", fallback, language);
}
