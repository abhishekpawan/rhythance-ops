/**
 * A page number or a page size from the query string: a whole number of 1 or more, otherwise the default (the text
 * "abc", zero, a negative number, nothing, or a parameter sent twice). R-6b, inbox 97 (b): until then these were
 * answered with an empty page, or a 500 for a negative page.
 */
export function positiveWhole(value: unknown, fallback: number) {
  const n = typeof value === "string" ? parseInt(value, 10) : NaN;
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

/** The page, the page size and the first row of the page a list asks for (the query string's `page` and `limit`). */
export function readPaging(query: { page?: unknown; limit?: unknown }) {
  const page = positiveWhole(query.page, 1);
  const limit = positiveWhole(query.limit, 10);
  return { page, limit, offset: (page - 1) * limit };
}

/**
 * The `pagination` of a list's answer. `hasRows` is false for an empty page: it has no next and no previous page,
 * whatever the page number (a page past the end shows nothing and offers no way on).
 */
export function pagingAnswer(p: {
  page: number;
  limit: number;
  total: number;
  totalFiltered: number;
  hasRows: boolean;
}) {
  const totalPages = Math.ceil(p.totalFiltered / p.limit);
  return {
    page: p.page,
    limit: p.limit,
    total: p.total,
    totalFiltered: p.totalFiltered,
    totalPages,
    hasNextPage: p.hasRows && p.page < totalPages,
    hasPrevPage: p.hasRows && p.page > 1,
  };
}
