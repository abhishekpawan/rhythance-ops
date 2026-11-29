/**
 * A page number or a page size from the query string: a whole number of 1 or more, otherwise the default (the text
 * "abc", zero, a negative number, nothing, or a parameter sent twice). R-6b, inbox 97 (b): until then these were
 * answered with an empty page, or a 500 for a negative page.
 */
export function positiveWhole(value: unknown, fallback: number) {
  const n = typeof value === "string" ? parseInt(value, 10) : NaN;
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}
