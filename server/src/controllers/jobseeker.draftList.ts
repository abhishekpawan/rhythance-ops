import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";
import { applyDraftFilters } from "../services/jobseeker.filters.js";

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

    filteredCountQuery = applyDraftFilters(filteredCountQuery, draftFilters);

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
    mainQuery = applyDraftFilters(mainQuery, draftFilters);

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

    // Fetch user details for all users
    const userDetailsMap: { [key: string]: any } = {};

    for (const userId of allUserIds) {
      try {
        const { data: userData, error: userError } =
          await supabaseAdmin.auth.admin.getUserById(userId);
        if (!userError && userData?.user) {
          const user = userData.user;
          userDetailsMap[userId] = {
            id: user.id,
            email: user.email,
            name:
              user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              user.email?.split("@")[0] ||
              "Unknown",
            userType: user.user_metadata?.user_type || "Unknown",
            createdAt: user.created_at,
            updatedAt: user.updated_at,
          };
        }
      } catch (userFetchError) {
        console.error(`Error fetching user ${userId}:`, userFetchError);
        userDetailsMap[userId] = null;
      }
    }

    // Transform drafts format to match client expectations
    let formattedDrafts = drafts.map((draft: any) => {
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

    // Apply creator and updater filters (these need to be done after user details are fetched)
    if (creatorFilter) {
      formattedDrafts = formattedDrafts.filter((draft) => {
        const creator = draft.creatorDetails;
        if (!creator) return false;
        const searchTerm = creatorFilter.toLowerCase();
        return (
          (creator.name && creator.name.toLowerCase().includes(searchTerm)) ||
          (creator.email && creator.email.toLowerCase().includes(searchTerm))
        );
      });
    }

    if (updaterFilter) {
      formattedDrafts = formattedDrafts.filter((draft) => {
        const updater = draft.updaterDetails;
        if (!updater) return false;
        const searchTerm = updaterFilter.toLowerCase();
        return (
          (updater.name && updater.name.toLowerCase().includes(searchTerm)) ||
          (updater.email && updater.email.toLowerCase().includes(searchTerm))
        );
      });
    }

    // Note: If creator/updater filters are applied, the pagination might not be accurate
    // This is a limitation when filtering by related data that requires additional API calls
    const finalCount =
      creatorFilter || updaterFilter
        ? formattedDrafts.length
        : filteredCount || 0;
    const totalPages = Math.ceil(finalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      drafts: formattedDrafts,
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        totalFiltered: finalCount,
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
