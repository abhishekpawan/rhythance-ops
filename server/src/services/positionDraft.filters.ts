// The position drafts list's filters and column list: no database, no network. Moved out of
// routes/positionDrafts.ts unchanged (R-8s). applyPositionDraftFilters only calls methods on the query it is given.
//
// Since R-8b step 2c (inbox 137) the text of a search box or a column filter is matched as text (the helpers of the clients
// lists, `textFilters.ts`), and a date that is not a date is ignored.
import { dayOf } from "./position.filters.js";
import { anyContainsText, containsText } from "./textFilters.js";

// Columns of GET /api/positions/draft
export const POSITION_DRAFTS_LIST_SELECT = `
          id,
          title,
          client_name,
          position_code,
          position_number,
          start_date,
          show_on_job_portal,
          last_updated,
          created_at,
          updated_at,
          created_by_user_id,
          updated_by_user_id
        `;

// Helper function to apply filters to position drafts query
export function applyPositionDraftFilters(
  query: any,
  filters: {
    search?: string;
    titleFilter?: string;
    clientFilter?: string;
    positionIdFilter?: string;
    positionCodeFilter?: string;
    creatorFilter?: string;
    updaterFilter?: string;
    dateFilter?: string;
    createdDateFilter?: string;
    startDateFilter?: string;
  }
) {
  const {
    search,
    titleFilter,
    clientFilter,
    positionIdFilter,
    positionCodeFilter,
    dateFilter,
    createdDateFilter,
    startDateFilter,
  } = filters;

  // Global search across multiple fields
  if (search && search.trim()) {
    query = anyContainsText(
      query,
      ["title", "position_code", "position_number", "client_name"],
      search.trim()
    );
  }

  // Individual field filters
  if (titleFilter && titleFilter.trim()) {
    query = containsText(query, "title", titleFilter.trim());
  }

  if (clientFilter && clientFilter.trim()) {
    query = containsText(query, "client_name", clientFilter.trim());
  }

  if (positionIdFilter && positionIdFilter.trim()) {
    query = containsText(query, "position_code", positionIdFilter.trim());
  }

  if (positionCodeFilter && positionCodeFilter.trim()) {
    query = containsText(query, "position_number", positionCodeFilter.trim());
  }

  // Date filters: a day on its own, as the server's day boundaries (a filter that is not a date is ignored)
  const dayRange = (filter: string | undefined): [string, string] | null => {
    const day = dayOf(filter);
    if (!day) return null;
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    return [day.toISOString(), nextDay.toISOString()];
  };
  for (const [column, filter] of [
    ["updated_at", dateFilter],
    ["created_at", createdDateFilter],
    ["start_date", startDateFilter],
  ] as const) {
    const range = dayRange(filter);
    if (range) query = query.gte(column, range[0]).lt(column, range[1]);
  }

  return query;
}
