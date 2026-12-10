import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import {
  applyPositionDraftFilters,
  POSITION_DRAFTS_LIST_SELECT,
} from "../services/positionDraft.filters.js";
import { readPaging } from "../services/listPaging.js";
import { queryText } from "../services/textFilters.js";

// Interface for position draft database record
interface DbPositionDraft {
  id: string;
  user_id: string;
  title: string;
  client_name: string;
  position_code: string;
  position_number: string;
  start_date: string;
  show_on_job_portal: boolean;
  last_updated: string;
  created_at: string;
  updated_at: string;
  created_by_user_id: string;
  updated_by_user_id: string;
}

export const listPositionDrafts = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    // Parse query parameters. A text that is not text (sent twice) counts as empty, and a page or size that is not a whole
    // number of 1 or more is the default (R-8b step 2c, inbox 137).
    const text = (name: string) => queryText(req.query[name]);
    const search = text("search");
    const titleFilter = text("titleFilter");
    const clientFilter = text("clientFilter");
    const positionIdFilter = text("positionIdFilter");
    const positionCodeFilter = text("positionCodeFilter");
    const creatorFilter = text("creatorFilter");
    const updaterFilter = text("updaterFilter");
    const dateFilter = text("dateFilter");
    const createdDateFilter = text("createdDateFilter");
    const startDateFilter = text("startDateFilter");

    const { page, limit, offset } = readPaging(req.query);

    // Build base query with selected fields for better performance
    let baseQuery = supabase
      .from("position_drafts")
      .select(POSITION_DRAFTS_LIST_SELECT);

    // Get total count (unfiltered)
    const { count: totalCount, error: countError } = await supabase
      .from("position_drafts")
      .select("*", { count: "exact", head: true });

    if (countError) {
      console.error("Error getting total count:", countError);
      return res
        .status(500)
        .json({ error: "Failed to get total count of drafts" });
    }

    // Apply filters to get filtered count
    let filteredCountQuery = supabase
      .from("position_drafts")
      .select("*", { count: "exact", head: true });

    filteredCountQuery = applyPositionDraftFilters(filteredCountQuery, {
      search,
      titleFilter,
      clientFilter,
      positionIdFilter,
      positionCodeFilter,
      dateFilter,
      createdDateFilter,
      startDateFilter,
    });

    const { count: filteredCount, error: filteredCountError } =
      await filteredCountQuery;

    if (filteredCountError) {
      console.error("Error getting filtered count:", filteredCountError);
      return res
        .status(500)
        .json({ error: "Failed to get filtered count of drafts" });
    }

    // Apply filters to main query
    let mainQuery = applyPositionDraftFilters(baseQuery, {
      search,
      titleFilter,
      clientFilter,
      positionIdFilter,
      positionCodeFilter,
      dateFilter,
      createdDateFilter,
      startDateFilter,
    });

    // Apply pagination and execute query
    const { data: drafts, error } = await mainQuery
      .range(offset, offset + limit - 1)
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Error fetching position drafts:", error);
      return res.status(500).json({ error: "Failed to fetch drafts" });
    }

    if (!drafts) {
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

    // Type the drafts array properly
    const typedDrafts = drafts as DbPositionDraft[];

    // Collect all user IDs to fetch their details
    const creatorIds = [
      ...new Set(
        typedDrafts
          .map((draft: DbPositionDraft) => draft.created_by_user_id)
          .filter(Boolean)
      ),
    ];
    const updaterIds = [
      ...new Set(
        typedDrafts
          .map((draft: DbPositionDraft) => draft.updated_by_user_id)
          .filter(Boolean)
      ),
    ];
    const allUserIds = [...new Set([...creatorIds, ...updaterIds])];

    // Fetch user details for all users
    const userDetailsMap: { [key: string]: any } = {};
    if (allUserIds.length > 0) {
      try {
        const userPromises = allUserIds.map(async (userId: string) => {
          try {
            const { data: userData, error: userError } =
              await supabase.auth.admin.getUserById(userId);
            if (!userError && userData?.user) {
              return {
                userId,
                details: {
                  id: userData.user.id,
                  email: userData.user.email,
                  name: userData.user.user_metadata?.name || "Unknown",
                  userType: userData.user.user_metadata?.user_type || "Unknown",
                  createdAt: userData.user.created_at,
                },
              };
            }
            return { userId, details: null };
          } catch (err) {
            console.error(`Error fetching user details for ${userId}:`, err);
            return { userId, details: null };
          }
        });

        const userResults = await Promise.all(userPromises);
        userResults.forEach(({ userId, details }) => {
          if (details) {
            userDetailsMap[userId] = details;
          }
        });
      } catch (error) {
        console.error("Error fetching user details:", error);
        // Continue without user details if there's an error
      }
    }

    // Transform drafts format to match client expectations
    const formattedDrafts = typedDrafts.map((draft: DbPositionDraft) => {
      const formattedDraft = {
        id: draft.id,
        userId: draft.user_id || draft.created_by_user_id,
        title: draft.title || "",
        clientName: draft.client_name,
        positionCode: draft.position_code,
        positionNumber: draft.position_number,
        startDate: draft.start_date,
        showOnJobPortal: draft.show_on_job_portal,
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

    // Apply server-side user-based filters (creator/updater) after user details are fetched
    let finalFilteredDrafts = formattedDrafts;

    if (creatorFilter && creatorFilter.trim()) {
      const creatorTerm = creatorFilter.trim().toLowerCase();
      finalFilteredDrafts = finalFilteredDrafts.filter(
        (draft) =>
          (draft.creatorDetails?.name &&
            draft.creatorDetails.name.toLowerCase().includes(creatorTerm)) ||
          (draft.creatorDetails?.email &&
            draft.creatorDetails.email.toLowerCase().includes(creatorTerm))
      );
    }

    if (updaterFilter && updaterFilter.trim()) {
      const updaterTerm = updaterFilter.trim().toLowerCase();
      finalFilteredDrafts = finalFilteredDrafts.filter(
        (draft) =>
          (draft.updaterDetails?.name &&
            draft.updaterDetails.name.toLowerCase().includes(updaterTerm)) ||
          (draft.updaterDetails?.email &&
            draft.updaterDetails.email.toLowerCase().includes(updaterTerm))
      );
    }

    // Calculate pagination info
    const totalFiltered = filteredCount || 0;
    const totalPages = Math.ceil(totalFiltered / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      drafts: finalFilteredDrafts,
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        totalFiltered,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    console.error("Unexpected error fetching position drafts:", error);
    res
      .status(500)
      .json({ error: "An unexpected error occurred while fetching drafts" });
  }
};
