import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";
import {
  applyDraftFilters,
  userMatches,
} from "../services/jobseeker.filters.js";
import {
  loadDraftUsers,
  type DraftUser,
} from "../services/jobseeker.draftUsers.js";

/**
 * @route GET /api/jobseekers/drafts
 * @desc Get all jobseeker profile drafts with pagination and filtering
 * @access Private (Admin, Recruiter)
 */
export const listJobseekerDrafts = async (req: Request, res: Response) => {
  try {
    // Extract pagination and filter parameters from query
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = ((req.query.search as string) || "").trim();
    const emailFilter = ((req.query.emailFilter as string) || "").trim();
    const creatorFilter = ((req.query.creatorFilter as string) || "").trim();
    const updaterFilter = ((req.query.updaterFilter as string) || "").trim();
    const dateFilter = ((req.query.dateFilter as string) || "").trim();
    const createdDateFilter = (
      (req.query.createdDateFilter as string) || ""
    ).trim();

    // Calculate offset for pagination
    const offset = (page - 1) * limit;

    const draftFilters = { search, emailFilter, dateFilter, createdDateFilter };

    // The creator and updater boxes match the name or e-mail of a sign-in account, which the drafts table does not hold.
    // The accounts behind the drafts the other filters leave are looked up first and the matching ones go into the query
    // as an id list, so the counts and the page are of what matched (before, the page was cut first: inbox 43).
    const users: { [key: string]: DraftUser | null } = {};
    let creatorMatches: string[] | null = null;
    let updaterMatches: string[] | null = null;
    if (creatorFilter || updaterFilter) {
      const { data: candidates, error: candidatesError } =
        await applyDraftFilters(
          supabaseAdmin
            .from("jobseeker_profile_drafts")
            .select("created_by_user_id, updated_by_user_id"),
          draftFilters
        );
      if (candidatesError) {
        console.error("Error fetching drafts:", candidatesError);
        return res.status(500).json({ error: "Failed to fetch drafts" });
      }
      const idsOf = (field: "created_by_user_id" | "updated_by_user_id") =>
        [
          ...new Set(
            (candidates || [])
              .map((draft: Record<string, string | null>) => draft[field])
              .filter(Boolean)
          ),
        ] as string[];
      if (creatorFilter) {
        const ids = idsOf("created_by_user_id");
        await loadDraftUsers(ids, users);
        creatorMatches = ids.filter((id) =>
          userMatches(users[id], creatorFilter)
        );
      }
      if (updaterFilter) {
        const ids = idsOf("updated_by_user_id");
        await loadDraftUsers(ids, users);
        updaterMatches = ids.filter((id) =>
          userMatches(users[id], updaterFilter)
        );
      }
    }
    const narrow = (query: any) => {
      query = applyDraftFilters(query, draftFilters);
      if (creatorMatches)
        query = query.in("created_by_user_id", creatorMatches);
      if (updaterMatches)
        query = query.in("updated_by_user_id", updaterMatches);
      return query;
    };

    // Get total count (unfiltered)
    const { count: totalCount, error: totalCountError } = await supabaseAdmin
      .from("jobseeker_profile_drafts")
      .select("*", { count: "exact", head: true });

    if (totalCountError) {
      console.error("Error getting total count of drafts:", totalCountError);
      return res
        .status(500)
        .json({ error: "Failed to get total count of drafts" });
    }

    // Get filtered count
    let filteredCountQuery = supabaseAdmin
      .from("jobseeker_profile_drafts")
      .select("*", { count: "exact", head: true });

    filteredCountQuery = narrow(filteredCountQuery);

    const { count: filteredCount, error: filteredCountError } =
      await filteredCountQuery;

    if (filteredCountError) {
      console.error(
        "Error getting filtered count of drafts:",
        filteredCountError
      );
      return res
        .status(500)
        .json({ error: "Failed to get filtered count of drafts" });
    }

    // Build main query with selected fields
    const selectedFields = [
      "id",
      "user_id",
      "email",
      "last_updated",
      "created_at",
      "created_by_user_id",
      "updated_at",
      "updated_by_user_id",
    ].join(", ");

    let mainQuery = supabaseAdmin
      .from("jobseeker_profile_drafts")
      .select(selectedFields);

    // Apply filters to main query
    mainQuery = narrow(mainQuery);

    // Apply pagination and execute query
    const { data: drafts, error } = await mainQuery
      .range(offset, offset + limit - 1)
      .order("last_updated", { ascending: false });

    if (error) {
      console.error("Error fetching drafts:", error);
      return res.status(500).json({ error: "Failed to fetch drafts" });
    }

    if (!drafts || drafts.length === 0) {
      return res.json({
        drafts: [],
        pagination: {
          page,
          limit,
          total: totalCount || 0,
          totalFiltered: filteredCount || 0,
          totalPages: Math.ceil((filteredCount || 0) / limit),
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    }

    // Collect all user IDs to fetch their details
    const creatorIds = [
      ...new Set(
        drafts.map((draft: any) => draft.created_by_user_id).filter(Boolean)
      ),
    ];
    const updaterIds = [
      ...new Set(
        drafts.map((draft: any) => draft.updated_by_user_id).filter(Boolean)
      ),
    ];
    const allUserIds = [...new Set([...creatorIds, ...updaterIds])];

    // Fetch user details for all users (the ones the filter boxes already looked up are kept)
    const userDetailsMap = await loadDraftUsers(allUserIds, users);

    // Transform drafts format to match client expectations
    const formattedDrafts = drafts.map((draft: any) => {
      const formattedDraft = {
        id: draft.id,
        user_id: draft.user_id,
        email: draft.email || "",
        lastUpdated: draft.last_updated,
        createdAt: draft.created_at,
        createdByUserId: draft.created_by_user_id,
        updatedAt: draft.updated_at,
        updatedByUserId: draft.updated_by_user_id,
        creatorDetails: draft.created_by_user_id
          ? userDetailsMap[draft.created_by_user_id] || null
          : null,
        updaterDetails: draft.updated_by_user_id
          ? userDetailsMap[draft.updated_by_user_id] || null
          : null,
      };

      return formattedDraft;
    });

    const totalPages = Math.ceil((filteredCount || 0) / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      drafts: formattedDrafts,
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        totalFiltered: filteredCount || 0,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    console.error("Unexpected error fetching drafts:", error);
    res
      .status(500)
      .json({ error: "An unexpected error occurred while fetching drafts" });
  }
};
