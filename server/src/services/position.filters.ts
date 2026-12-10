// The positions list's filters and column lists: no database, no network. Moved out of routes/positions.ts
// unchanged (R-8s). applyPositionFilters only calls methods on the query it is given.
//
// Since R-8b step 2c (inbox 137) the text of a search box or a column filter is matched as text (the helpers of the clients
// lists, `textFilters.ts`): nothing in it is read as filter syntax or as a pattern, and a date that is not a date is ignored.
import { anyContainsText, containsText } from "./textFilters.js";

/** The day a date filter names, or null when it is not a date (the filter is then ignored, as on the clients lists) */
export function dayOf(filter: string | undefined) {
  if (!filter) return null;
  const day = new Date(filter);
  return Number.isNaN(day.getTime()) ? null : day;
}

// Columns of GET /api/positions
export const POSITIONS_LIST_SELECT = `
          id,
          position_code,
          position_number,
          title,
          start_date,
          end_date,
          city, 
          province,
          employment_term,
          employment_type, 
          position_category,
          experience,
          show_on_job_portal,
          stat,
          created_at,
          client,
          client_name,
          assigned_jobseekers,
          number_of_positions,
          payrate_type,
          regular_pay_rate,
          premium_pay_rate,
          bill_rate,
          is_subcategory,
          subcategory_position
        `;

// Columns of GET /api/positions/client/:clientId
export const CLIENT_POSITIONS_LIST_SELECT = `
          id,
          position_code, 
          position_number,
          title,
          start_date,
          end_date,
          employment_term,
          employment_type, 
          position_category,
          experience,
          show_on_job_portal,
          stat,
          created_at,
          client_name,
          assigned_jobseekers,
          number_of_positions,
          payrate_type,
          regular_pay_rate,
          premium_pay_rate,
          bill_rate,
          preferred_payment_method,
          terms,
          markup,
          overtime_enabled,
          overtime_hours,
          overtime_bill_rate,
          overtime_pay_rate,
          city,
          province,
          is_subcategory,
          subcategory_position
        `;

/**
 * Helper function to apply filters to a Supabase query
 */
export function applyPositionFilters(
  query: any,
  filters: {
    search?: string;
    positionIdFilter?: string;
    positionNumberFilter?: string;
    titleFilter?: string;
    clientFilter?: string;
    locationFilter?: string;
    employmentTermFilter?: string;
    employmentTypeFilter?: string;
    positionCategoryFilter?: string;
    experienceFilter?: string;
    showOnPortalFilter?: string;
    dateFilter?: string;
    isSubcategoryFilter?: string;
    showAllSiblingsFilter?: string;
  }
) {
  const {
    search,
    positionIdFilter,
    positionNumberFilter,
    titleFilter,
    clientFilter,
    locationFilter,
    employmentTermFilter,
    employmentTypeFilter,
    positionCategoryFilter,
    experienceFilter,
    showOnPortalFilter,
    dateFilter,
    isSubcategoryFilter,
    showAllSiblingsFilter,
  } = filters;

  // Global search across multiple fields
  if (search && search.trim().length > 0) {
    query = anyContainsText(
      query,
      [
        "position_code",
        "position_number",
        "title",
        "city",
        "province",
        "employment_term",
        "employment_type",
        "position_category",
        "experience",
        "client_name",
      ],
      search.trim()
    );
  }

  // Individual column filters
  if (positionIdFilter && positionIdFilter.trim().length > 0) {
    query = containsText(query, "position_code", positionIdFilter.trim());
  }

  if (positionNumberFilter && positionNumberFilter.trim().length > 0) {
    query = containsText(query, "position_number", positionNumberFilter.trim());
  }

  if (titleFilter && titleFilter.trim().length > 0) {
    query = containsText(query, "title", titleFilter.trim());
  }

  if (locationFilter && locationFilter.trim().length > 0) {
    query = anyContainsText(query, ["city", "province"], locationFilter.trim());
  }

  if (employmentTermFilter && employmentTermFilter !== "all") {
    query = query.eq("employment_term", employmentTermFilter);
  }

  if (employmentTypeFilter && employmentTypeFilter !== "all") {
    query = query.eq("employment_type", employmentTypeFilter);
  }

  if (positionCategoryFilter && positionCategoryFilter !== "all") {
    query = query.eq("position_category", positionCategoryFilter);
  }

  if (experienceFilter && experienceFilter !== "all") {
    query = query.eq("experience", experienceFilter);
  }

  if (showOnPortalFilter && showOnPortalFilter !== "all") {
    const showOnPortal =
      showOnPortalFilter === "true" || showOnPortalFilter === "Yes";
    query = query.eq("show_on_job_portal", showOnPortal);
  }

  const filterDate = dayOf(dateFilter);
  if (filterDate) {
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("start_date", filterDate.toISOString().split("T")[0])
      .lt("start_date", nextDay.toISOString().split("T")[0]);
  }

  if (clientFilter && clientFilter.trim().length > 0) {
    query = containsText(query, "client_name", clientFilter.trim());
  }

  if (isSubcategoryFilter && isSubcategoryFilter !== "all") {
    const isSubcategory = isSubcategoryFilter === "true";
    query = query.eq("is_subcategory", isSubcategory);
  }

  // Hide sibling subcategory types from lists to visually group them unless explicitly requested
  if (showAllSiblingsFilter !== "true") {
    query = query.or("is_subcategory.eq.false,is_primary_subcategory.eq.true");
  }

  return query;
}
