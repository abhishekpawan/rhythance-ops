import { formatCalendarDate } from "../../utils/dateUtils";

/**
 * How the jobseeker profile view writes a date (inbox 163).
 * - Without a time (`showTime` false: date of birth, SIN and work permit expiry, a position's start and end): a
 *   calendar date, shown as stored (`1990-01-15`). It is never turned into an instant, so no time zone can move it
 *   (a date at midnight UTC printed in Toronto time is the day before).
 * - With a time (created, updated, consent sent and completed): the moment in Toronto time, `2026-07-10, 10:00 a.m.`.
 */
export function formatProfileDate(
  value?: string | null,
  showTime: boolean = true
): string {
  if (!value) return "N/A";
  if (!showTime) return formatCalendarDate(value, "iso", value);
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  return date.toLocaleString("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
