// The position drafts list's filters and column list: no database, no network. Moved out of
// routes/positionDrafts.ts unchanged (R-8s). applyPositionDraftFilters only calls methods on the query it is given.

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
    const searchTerm = search.trim();
    query = query.or(
      `title.ilike.%${searchTerm}%,position_code.ilike.%${searchTerm}%,position_number.ilike.%${searchTerm}%,client_name.ilike.%${searchTerm}%`
    );
  }

  // Individual field filters
  if (titleFilter && titleFilter.trim()) {
    query = query.ilike("title", `%${titleFilter.trim()}%`);
  }

  if (clientFilter && clientFilter.trim()) {
    query = query.ilike("client_name", `%${clientFilter.trim()}%`);
  }

  if (positionIdFilter && positionIdFilter.trim()) {
    query = query.ilike("position_code", `%${positionIdFilter.trim()}%`);
  }

  if (positionCodeFilter && positionCodeFilter.trim()) {
    query = query.ilike("position_number", `%${positionCodeFilter.trim()}%`);
  }

  // Date filters
  if (dateFilter) {
    const filterDate = new Date(dateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("updated_at", filterDate.toISOString())
      .lt("updated_at", nextDay.toISOString());
  }

  if (createdDateFilter) {
    const filterDate = new Date(createdDateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("created_at", filterDate.toISOString())
      .lt("created_at", nextDay.toISOString());
  }

  if (startDateFilter) {
    const filterDate = new Date(startDateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("start_date", filterDate.toISOString())
      .lt("start_date", nextDay.toISOString());
  }

  return query;
}
