// The positions routes' pure helpers: no database, no network. Moved out of routes/positions.ts unchanged
// (R-8s); routes/positionDrafts.ts had an identical copy of camelToSnakeCase and now uses this one.
import type { SubcategoryPositionDetailInput } from "../types.js";

/** Convert camelCase to snake_case properly handling consecutive capital letters */
export function camelToSnakeCase(str: string): string {
  // Special handling for known problematic fields
  if (str === "documentsRequired") return "documents_required";

  // For other fields, general algorithm
  let result = "";
  let prevChar = "";

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (i === 0) {
      // First character is always lowercase
      result += char.toLowerCase();
    } else if (char === char.toUpperCase() && char !== char.toLowerCase()) {
      // This is a capital letter

      // If previous char was also uppercase and not the first char, don't add another underscore
      if (
        prevChar === prevChar.toUpperCase() &&
        prevChar !== prevChar.toLowerCase() &&
        i > 1
      ) {
        result += char.toLowerCase();
      } else {
        result += "_" + char.toLowerCase();
      }
    } else {
      result += char;
    }

    prevChar = char;
  }

  return result;
}

/**
 * Helper function to normalize date string to YYYY-MM-DD
 */
export function normalizeDateStr(d?: string | null): string | undefined {
  if (!d) return undefined;
  return d.split("T")[0];
}

/** True for a day that exists on the calendar, written YYYY-MM-DD (so not "banana", and not 30 February) */
export function isCalendarDate(d: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const parsed = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(d);
}

/**
 * A row from the database with every key in camelCase, after the entries of `leading` (the order the answers have always
 * had: the client's name first). The values are not touched.
 */
export function toCamelCaseRow(
  row: Record<string, unknown>,
  leading: Record<string, unknown> = {}
): Record<string, any> {
  return Object.entries(row).reduce(
    (acc, [key, value]) => {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) =>
        letter.toUpperCase()
      );
      acc[camelKey] = value;
      return acc;
    },
    { ...leading } as Record<string, any>
  );
}

/**
 * One row of a subcategory position (R-8b step 6; the create and the update both made it by hand): the position's own
 * columns with the title and the rate columns of one type. `base` is the position's columns in snake_case; the first
 * row of the group is the primary one.
 */
export function subcategoryRow(
  base: Record<string, any>,
  detail: SubcategoryPositionDetailInput,
  isPrimary: boolean,
  groupId: string | null
): Record<string, any> {
  const row = { ...base };
  row.is_primary_subcategory = isPrimary;
  row.title = `${base.title} - ${detail.subcategoryPosition}`;
  row.subcategory_position = detail.subcategoryPosition;
  row.subcategory_group_id = groupId;
  row.payrate_type = detail.payrateType;
  row.number_of_positions = detail.numberOfPositions;
  row.regular_pay_rate = detail.regularPayRate;
  row.premium_pay_rate = detail.premiumPayRate;
  row.markup = detail.markup;
  row.bill_rate = detail.billRate;
  return row;
}
