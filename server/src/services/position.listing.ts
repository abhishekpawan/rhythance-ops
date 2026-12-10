// What the positions list and a client's positions list share (R-8b step 6): the query string, the three queries (the whole
// count, the filtered count, the page), the rows made ready for the browser and the paging answer. The two controllers add
// what they alone answer (the client check and the client block of the by-client list; the batch of inactive clients of
// the all-positions list). Moved out of `controllers/position.list.ts` and `position.clientList.ts`, which wrote it twice.
import { supabase } from "./position.client.js";
import {
  syncAssignedJobseekers,
  updatePositionAssignedJobseekers,
} from "./position.assignments.sync.js";
import { applyPositionFilters } from "./position.filters.js";
import { readPaging } from "./listPaging.js";
import { queryText } from "./textFilters.js";

type PositionFilters = Parameters<typeof applyPositionFilters>[1];

/**
 * The filters and the paging a list asks for. A text that is not text (sent twice) counts as empty, and a page or size
 * that is not a whole number of 1 or more is the default (R-8b step 2c). `withClientFilter`: the all-positions list reads
 * `clientFilter`; a client's list never does (it is already one client).
 */
export function readPositionListQuery(
  query: Record<string, unknown>,
  withClientFilter: boolean
) {
  const text = (name: string) => queryText(query[name]);
  const showAllSiblings = text("showAllSiblings");
  const filters: PositionFilters = {
    search: text("search"),
    positionIdFilter: text("positionIdFilter"),
    positionNumberFilter: text("positionNumberFilter"),
    titleFilter: text("titleFilter"),
    ...(withClientFilter ? { clientFilter: text("clientFilter") } : {}),
    locationFilter: text("locationFilter"),
    employmentTermFilter: text("employmentTermFilter"),
    employmentTypeFilter: text("employmentTypeFilter"),
    positionCategoryFilter: text("positionCategoryFilter"),
    experienceFilter: text("experienceFilter"),
    showOnPortalFilter: text("showOnPortalFilter"),
    dateFilter: text("dateFilter"),
    isSubcategoryFilter: text("isSubcategoryFilter"),
    showAllSiblingsFilter: showAllSiblings,
  };
  return { filters, showAllSiblings, paging: readPaging(query) };
}

export type PositionPage =
  | { ok: true; totalCount: number; filteredCount: number; positions: any[] }
  | { ok: false; status: 500; error: string };

/**
 * The whole count, the filtered count and one page of positions, newest first. `clientId`: only that client's positions.
 * `fetchError` is the answer's text when the page itself cannot be read.
 */
export async function loadPositionPage(options: {
  filters: PositionFilters;
  showAllSiblings: string;
  paging: { limit: number; offset: number };
  select: string;
  clientId?: string;
  fetchError: string;
}): Promise<PositionPage> {
  const { filters, showAllSiblings, paging, select, clientId, fetchError } =
    options;
  const ofClient = (query: any) =>
    clientId ? query.eq("client", clientId) : query;

  // Build the base query with all necessary fields, and apply all filters at database level
  const baseQuery = applyPositionFilters(
    ofClient(supabase.from("positions").select(select)),
    filters
  );

  // Get total count (unfiltered)
  let totalCountQuery = ofClient(
    supabase.from("positions").select("*", { count: "exact", head: true })
  );
  if (showAllSiblings !== "true") {
    totalCountQuery = totalCountQuery.or(
      "is_subcategory.eq.false,is_primary_subcategory.eq.true"
    );
  }
  const { count: totalCount, error: countError } = await totalCountQuery;

  if (countError) {
    console.error("Error getting total count:", countError);
    return {
      ok: false,
      status: 500,
      error: "Failed to get total count of positions",
    };
  }

  // Get filtered count
  const countQuery = applyPositionFilters(
    ofClient(
      supabase.from("positions").select("*", { count: "exact", head: true })
    ),
    filters
  );
  const { count: filteredCount, error: filteredCountError } = await countQuery;

  if (filteredCountError) {
    console.error("Error getting filtered count:", filteredCountError);
    return {
      ok: false,
      status: 500,
      error: "Failed to get filtered count of positions",
    };
  }

  // Apply pagination and execute main query
  const { data: positions, error } = await baseQuery
    .range(paging.offset, paging.offset + paging.limit - 1)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(
      clientId
        ? "Error fetching client positions:"
        : "Error fetching positions:",
      error
    );
    return { ok: false, status: 500, error: fetchError };
  }

  return {
    ok: true,
    totalCount: totalCount || 0,
    filteredCount: filteredCount || 0,
    positions: positions || [],
  };
}

/** The clients (by id) of these positions that have been inactive for 30 days. */
export async function inactiveClientsOf(positions: any[]) {
  const clientIds = [
    ...new Set(positions.map((p: any) => p.client).filter(Boolean)),
  ];
  const clientInactiveMap = new Map<string, boolean>();
  if (clientIds.length > 0) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const { data: clientActivities } = await supabase
      .from("clients")
      .select("id, last_activity_at, created_at")
      .in("id", clientIds as string[]);
    if (clientActivities) {
      clientActivities.forEach((c: any) => {
        const lastActivity = c.last_activity_at
          ? new Date(c.last_activity_at)
          : new Date(c.created_at);
        clientInactiveMap.set(c.id, lastActivity < thirtyDaysAgo);
      });
    }
  }
  return clientInactiveMap;
}

/**
 * The rows of a page made ready for the browser: the client name and the inactive flag first (`leading` gives them for a
 * row), then every column with its key in camelCase; the assigned list is brought in line with the assignments table.
 */
export function formatPositionRows(
  positions: any[],
  leading: (position: any) => Record<string, any>
) {
  return Promise.all(
    positions.map(async (position: any) => {
      // Create a clean position object without the client's name (it leads the row)
      const positionData = { ...position };
      delete positionData.client_name;

      // Sync assigned_jobseekers with active assignments from position_candidate_assignments table
      const activeJobseekers = await syncAssignedJobseekers(position.id);

      // Update the position data with synced assignments if they differ
      if (
        JSON.stringify(position.assigned_jobseekers || []) !==
        JSON.stringify(activeJobseekers)
      ) {
        await updatePositionAssignedJobseekers(position.id);
        positionData.assigned_jobseekers = activeJobseekers;
      }

      // Convert snake_case to camelCase
      return Object.entries(positionData).reduce(
        (acc, [key, value]) => {
          const camelKey = key.replace(/_([a-z])/g, (_, letter) =>
            letter.toUpperCase()
          );
          acc[camelKey] = value;
          return acc;
        },
        leading(position) as Record<string, any>
      );
    })
  );
}
