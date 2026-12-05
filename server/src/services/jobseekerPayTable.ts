import {
  grossForTimesheet,
  hoursForTimesheet,
  type PayrollTimesheetRow,
} from "./jobseekerPayroll.js";

/**
 * The jobseeker's own "pay by job" table: one row per timesheet. Pure
 * functions, no database.
 *
 * Privacy rule: a row carries ONLY the date, the position title, the hours and
 * the gross pay the jobseeker earns. Never a bill rate, an invoice amount, a
 * client name, an hourly pay rate or a deduction, so the agency's markup cannot
 * be worked out from it. Rows are built field by field; a database row is
 * never spread into the response.
 */

/** The only timesheet columns the route may select (the spec's API contract). */
export const PAY_TABLE_TIMESHEET_COLUMNS =
  "id, week_end_date, total_regular_hours, total_overtime_hours, regular_pay_rate, premium_pay_rate, overtime_pay_rate, bonus_amount, is_bulk, bulk_breakdown, position_id";

export interface PayTableTimesheet extends PayrollTimesheetRow {
  id: string;
  position_id?: string | null;
}

export interface PayTableRow {
  id: string;
  /** YYYY-MM-DD */
  weekEndDate: string;
  positionTitle: string | null;
  hours: number;
  grossPay: number;
}

/** Position id to its title (the `positions` table). */
export type PositionTitles = ReadonlyMap<string, string | null | undefined>;

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

interface BreakdownEntry {
  position_id?: unknown;
  position_title?: unknown;
}

const round2 = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const asText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/** The entries of a bulk timesheet's breakdown (empty unless it is a bulk timesheet with one). */
function bulkEntries(row: PayTableTimesheet): BreakdownEntry[] {
  return row.is_bulk && Array.isArray(row.bulk_breakdown)
    ? (row.bulk_breakdown as BreakdownEntry[]).filter(
        (entry) => entry && typeof entry === "object"
      )
    : [];
}

/** Every position id whose title the rows need (to look them up in one query). */
export function positionIdsOf(rows: PayTableTimesheet[]): string[] {
  const ids = new Set<string>();
  for (const row of rows) {
    if (typeof row.position_id === "string" && row.position_id) {
      ids.add(row.position_id);
    }
    for (const entry of bulkEntries(row)) {
      if (typeof entry.position_id === "string" && entry.position_id) {
        ids.add(entry.position_id);
      }
    }
  }
  return [...ids];
}

/**
 * The title of the row's position. A bulk timesheet lists the unique titles of
 * its breakdown, joined with ", " (the title of the position when it is still
 * known, else the one saved in the breakdown). `null` when none is found.
 */
export function positionTitleFor(
  row: PayTableTimesheet,
  titles: PositionTitles
): string | null {
  const entries = bulkEntries(row);

  if (entries.length > 0) {
    const unique: string[] = [];
    for (const entry of entries) {
      const fromMap =
        typeof entry.position_id === "string"
          ? asText(titles.get(entry.position_id))
          : "";
      const title = fromMap || asText(entry.position_title);
      if (title && !unique.includes(title)) unique.push(title);
    }
    if (unique.length > 0) return unique.join(", ");
  }

  const own =
    typeof row.position_id === "string"
      ? asText(titles.get(row.position_id))
      : "";
  return own || null;
}

/** One table row, built field by field. */
export function toPayTableRow(
  row: PayTableTimesheet,
  titles: PositionTitles
): PayTableRow {
  return {
    id: row.id,
    weekEndDate: String(row.week_end_date ?? "").slice(0, 10),
    positionTitle: positionTitleFor(row, titles),
    hours: round2(hoursForTimesheet(row)),
    grossPay: round2(grossForTimesheet(row)),
  };
}

export function toPayTableRows(
  rows: PayTableTimesheet[],
  titles: PositionTitles
): PayTableRow[] {
  return rows.map((row) => toPayTableRow(row, titles));
}

function wholeNumber(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/** `page` from the query string: a whole number of 1 or more, else 1. */
export function parsePage(value: unknown): number {
  const parsed = wholeNumber(value);
  return parsed !== null && parsed >= 1 ? parsed : DEFAULT_PAGE;
}

/** `limit` from the query string: a whole number of 1 or more, at most 50; else 10. */
export function parseLimit(value: unknown): number {
  const parsed = wholeNumber(value);
  if (parsed === null || parsed < 1) return DEFAULT_LIMIT;
  return Math.min(parsed, MAX_LIMIT);
}
