// The filters of the consent documents list and of the consent records list. The text of a search box or a column filter
// is matched as text (R-7b step 2, inbox 106; the same helpers as the clients lists), and a date that is not a date is
// ignored.
import {
  anyContainsText,
  containsText,
  literalRegex,
  quotedForOr,
} from "./client.filters.js";

/** The day a date filter names, or null when it is not a date (the filter is then ignored). */
export function dayOf(filter: string | undefined) {
  if (!filter) return null;
  const day = new Date(filter);
  return Number.isNaN(day.getTime()) ? null : day;
}

/**
 * The rows where any of `columns` contains `text` (as text, in any capitals) or one of the `extra` filters holds
 * (filters written for `or(...)`, for example `uploaded_by.in.(...)`).
 */
export function containsTextOr<Q>(
  query: { or(filters: string): Q },
  columns: string[],
  text: string,
  extra: string[] = []
): Q {
  const value = quotedForOr(literalRegex(text));
  return query.or(
    [...columns.map((c) => `${c}.imatch.${value}`), ...extra].join(",")
  );
}

/**
 * Helper function to apply filters to a Supabase query for consent documents
 */
export function applyConsentDocumentFilters(
  query: any,
  filters: {
    search?: string;
    fileNameFilter?: string;
    uploaderFilter?: string;
    statusFilter?: string;
    recipientTypeFilter?: string;
    dateFilter?: string;
  }
) {
  const { search, fileNameFilter, statusFilter, dateFilter } = filters;

  // Global search across multiple fields
  if (search && search.trim().length > 0) {
    query = anyContainsText(query, ["file_name", "file_path"], search.trim());
  }

  // Individual column filters
  if (fileNameFilter && fileNameFilter.trim().length > 0) {
    query = containsText(query, "file_name", fileNameFilter.trim());
  }

  if (statusFilter && statusFilter.trim().length > 0) {
    const status = statusFilter.trim().toLowerCase() === "active";
    query = query.eq("is_active", status);
  }

  // Note: recipientTypeFilter is handled in the list's own query (a join on the records)

  // Date filters
  const filterDate = dayOf(dateFilter);
  if (filterDate) {
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("created_at", filterDate.toISOString())
      .lt("created_at", nextDay.toISOString());
  }

  return query;
}

/**
 * Helper function to apply filters to consent records query
 */
export function applyConsentRecordFilters(
  query: any,
  filters: {
    search?: string;
    statusFilter?: string;
    typeFilter?: string;
    nameFilter?: string;
    dateFilter?: string;
  }
) {
  const { search, statusFilter, typeFilter, nameFilter, dateFilter } = filters;

  // Global search
  if (search && search.trim().length > 0) {
    query = containsText(query, "consented_name", search.trim());
  }

  // Status filter
  if (statusFilter && statusFilter.trim().length > 0) {
    query = query.eq("status", statusFilter.trim());
  }

  // Type filter
  if (typeFilter && typeFilter.trim().length > 0) {
    query = query.eq("consentable_type", typeFilter.trim());
  }

  // Name filter
  if (nameFilter && nameFilter.trim().length > 0) {
    query = containsText(query, "consented_name", nameFilter.trim());
  }

  // Date filter
  const filterDate = dayOf(dateFilter);
  if (filterDate) {
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("sent_at", filterDate.toISOString())
      .lt("sent_at", nextDay.toISOString());
  }

  return query;
}
