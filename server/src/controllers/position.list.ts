import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import {
  syncAssignedJobseekers,
  updatePositionAssignedJobseekers,
} from "../services/position.assignments.sync.js";
import {
  applyPositionFilters,
  POSITIONS_LIST_SELECT,
} from "../services/position.filters.js";
import { readPaging } from "../services/listPaging.js";
import { queryText } from "../services/textFilters.js";

export const listPositions = async (req: Request, res: Response) => {
  try {
    // Extract pagination and filter parameters from query. A text that is not text (sent twice) counts as empty, and a
    // page or size that is not a whole number of 1 or more is the default (R-8b step 2c, inbox 137).
    const text = (name: string) => queryText(req.query[name]);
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
      showAllSiblings,
    } = {
      search: text("search"),
      positionIdFilter: text("positionIdFilter"),
      positionNumberFilter: text("positionNumberFilter"),
      titleFilter: text("titleFilter"),
      clientFilter: text("clientFilter"),
      locationFilter: text("locationFilter"),
      employmentTermFilter: text("employmentTermFilter"),
      employmentTypeFilter: text("employmentTypeFilter"),
      positionCategoryFilter: text("positionCategoryFilter"),
      experienceFilter: text("experienceFilter"),
      showOnPortalFilter: text("showOnPortalFilter"),
      dateFilter: text("dateFilter"),
      isSubcategoryFilter: text("isSubcategoryFilter"),
      showAllSiblings: text("showAllSiblings"),
    };

    const { page: pageNum, limit: limitNum, offset } = readPaging(req.query);

    // Build the base query with all necessary fields
    let baseQuery = supabase.from("positions").select(POSITIONS_LIST_SELECT);

    // Apply all filters at database level
    baseQuery = applyPositionFilters(baseQuery, {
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
      showAllSiblingsFilter: showAllSiblings,
    });

    // Get total count (unfiltered)
    let totalCountQuery = supabase
      .from("positions")
      .select("*", { count: "exact", head: true });
    if (showAllSiblings !== "true") {
      totalCountQuery = totalCountQuery.or(
        "is_subcategory.eq.false,is_primary_subcategory.eq.true"
      );
    }
    const { count: totalCount, error: countError } = await totalCountQuery;

    if (countError) {
      console.error("Error getting total count:", countError);
      return res
        .status(500)
        .json({ error: "Failed to get total count of positions" });
    }

    // Get filtered count
    let countQuery = supabase
      .from("positions")
      .select("*", { count: "exact", head: true });

    countQuery = applyPositionFilters(countQuery, {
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
      showAllSiblingsFilter: showAllSiblings,
    });

    const { count: filteredCount, error: filteredCountError } =
      await countQuery;

    if (filteredCountError) {
      console.error("Error getting filtered count:", filteredCountError);
      return res
        .status(500)
        .json({ error: "Failed to get filtered count of positions" });
    }

    // Apply pagination and execute main query
    const { data: positions, error } = await baseQuery
      .range(offset, offset + limitNum - 1)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching positions:", error);
      return res.status(500).json({ error: "Failed to fetch positions" });
    }

    if (!positions || positions.length === 0) {
      return res.json({
        positions: [],
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount || 0,
          totalFiltered: filteredCount || 0,
          totalPages: Math.ceil((filteredCount || 0) / limitNum),
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    }

    // Transform the response to include clientName and convert snake_case to camelCase
    // Batch fetch client last_activity_at for inactivity check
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

    const formattedPositions = await Promise.all(
      positions.map(async (position: any) => {
        // Since we're only selecting specific fields, handle the clients data properly
        const clientName = position.client_name || null;

        // Create a clean position object without the clients nested object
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
        const formattedPosition = Object.entries(positionData).reduce(
          (acc, [key, value]) => {
            const camelKey = key.replace(/_([a-z])/g, (_, letter) =>
              letter.toUpperCase()
            );
            acc[camelKey] = value;
            return acc;
          },
          {
            clientName,
            clientIsInactive: clientInactiveMap.get(position.client) || false,
          } as Record<string, any>
        );

        return formattedPosition;
      })
    );

    // Calculate pagination metadata
    const totalFiltered = filteredCount || 0;
    const totalPages = Math.ceil(totalFiltered / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    return res.json({
      positions: formattedPositions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount || 0,
        totalFiltered,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    console.error("Unexpected error fetching positions:", error);
    return res.status(500).json({
      error: "An unexpected error occurred while fetching positions",
    });
  }
};
