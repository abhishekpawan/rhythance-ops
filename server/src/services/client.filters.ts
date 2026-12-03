/**
 * What the clients list and the drafts list do with the text a person types into a search box or a column filter.
 * The text is matched as text (R-6b, inbox 97 a): nothing in it is read as filter syntax or as a pattern.
 */

/**
 * The text as a regular expression that matches exactly that text: every character the expression language reads
 * (including `\`, which a LIKE pattern would also read, and `%`, `_` and `*`, which a LIKE filter takes for wildcards)
 * is escaped.
 */
export const literalRegex = (text: string) =>
  text.replace(/[\\^$.|?*+()[\]{}]/g, "\\$&");

/** A filter value inside `or(...)`: in double quotes, so commas, brackets, dots and colons in it are plain text. */
export const quotedForOr = (value: string) =>
  `"${value.replace(/[\\"]/g, "\\$&")}"`;

/** What a query string holds for a text parameter: its text, or nothing when it came more than once or as an object. */
export const queryText = (value: unknown) =>
  typeof value === "string" ? value : "";

/** The two calls of a Supabase query the filters use (each answers the query again). */
interface FilterableQuery<Q> {
  filter(column: string, operator: string, value: string): Q;
  or(filters: string): Q;
}

/** The rows whose `column` contains `text`, in any capitals. */
export function containsText<Q extends FilterableQuery<Q>>(
  query: Q,
  column: string,
  text: string
): Q {
  return query.filter(column, "imatch", literalRegex(text));
}

/** The rows where any of the `columns` contains `text`, in any capitals. */
export function anyContainsText<Q extends FilterableQuery<Q>>(
  query: Q,
  columns: string[],
  text: string
): Q {
  const value = quotedForOr(literalRegex(text));
  return query.or(columns.map((c) => `${c}.imatch.${value}`).join(","));
}

/**
 * Helper function to apply filters to a Supabase query
 */
export function applyClientFilters(
  query: any,
  filters: {
    searchTerm?: string;
    companyNameFilter?: string;
    shortCodeFilter?: string;
    listNameFilter?: string;
    contactFilter?: string;
    emailFilter?: string;
    mobileFilter?: string;
    paymentMethodFilter?: string;
    paymentCycleFilter?: string;
  }
) {
  const {
    searchTerm,
    companyNameFilter,
    shortCodeFilter,
    listNameFilter,
    contactFilter,
    emailFilter,
    mobileFilter,
    paymentMethodFilter,
    paymentCycleFilter,
  } = filters;

  // Global search across multiple fields
  if (searchTerm && searchTerm.trim().length > 0) {
    query = anyContainsText(
      query,
      [
        "company_name",
        "contact_person_name1",
        "email_address1",
        "short_code",
        "list_name",
      ],
      searchTerm.trim()
    );
  }

  // Individual column filters
  if (companyNameFilter && companyNameFilter.trim().length > 0) {
    query = containsText(query, "company_name", companyNameFilter.trim());
  }

  if (shortCodeFilter && shortCodeFilter.trim().length > 0) {
    query = containsText(query, "short_code", shortCodeFilter.trim());
  }

  if (listNameFilter && listNameFilter.trim().length > 0) {
    query = containsText(query, "list_name", listNameFilter.trim());
  }

  if (contactFilter && contactFilter.trim().length > 0) {
    query = containsText(query, "contact_person_name1", contactFilter.trim());
  }

  if (emailFilter && emailFilter.trim().length > 0) {
    query = containsText(query, "email_address1", emailFilter.trim());
  }

  if (mobileFilter && mobileFilter.trim().length > 0) {
    query = containsText(query, "mobile1", mobileFilter.trim());
  }

  if (paymentMethodFilter && paymentMethodFilter.trim().length > 0) {
    query = containsText(
      query,
      "preferred_payment_method",
      paymentMethodFilter.trim()
    );
  }

  if (paymentCycleFilter && paymentCycleFilter.trim().length > 0) {
    query = containsText(query, "pay_cycle", paymentCycleFilter.trim());
  }

  return query;
}
