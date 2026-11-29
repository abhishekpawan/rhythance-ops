import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import { convertObjectToCamelCase } from "../services/client.case.js";

export const getClientDrafts = async (req: Request, res: Response) => {
  try {
    // Extract pagination and filter parameters from query
    const {
      page = "1",
      limit = "10",
      search = "",
      companyNameFilter = "",
      shortCodeFilter = "",
      listNameFilter = "",
      contactPersonFilter = "",
      creatorFilter = "",
      updaterFilter = "",
      dateFilter = "",
      createdDateFilter = "",
    } = req.query as {
      page?: string;
      limit?: string;
      search?: string;
      companyNameFilter?: string;
      shortCodeFilter?: string;
      listNameFilter?: string;
      contactPersonFilter?: string;
      creatorFilter?: string;
      updaterFilter?: string;
      dateFilter?: string;
      createdDateFilter?: string;
    };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // Helper function to apply filters to a query
    const applyDraftFilters = (query: any) => {
      // Global search across multiple fields
      if (search && search.trim().length > 0) {
        const searchTerm = search.trim();
        query = query.or(
          `company_name.ilike.%${searchTerm}%,short_code.ilike.%${searchTerm}%,list_name.ilike.%${searchTerm}%,contact_person_name1.ilike.%${searchTerm}%`
        );
      }

      // Individual column filters
      if (companyNameFilter && companyNameFilter.trim().length > 0) {
        query = query.ilike("company_name", `%${companyNameFilter.trim()}%`);
      }

      if (shortCodeFilter && shortCodeFilter.trim().length > 0) {
        query = query.ilike("short_code", `%${shortCodeFilter.trim()}%`);
      }

      if (listNameFilter && listNameFilter.trim().length > 0) {
        query = query.ilike("list_name", `%${listNameFilter.trim()}%`);
      }

      if (contactPersonFilter && contactPersonFilter.trim().length > 0) {
        query = query.ilike(
          "contact_person_name1",
          `%${contactPersonFilter.trim()}%`
        );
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

      return query;
    };

    // Get total count (unfiltered)
    const { count: totalCount, error: totalCountError } = await supabase
      .from("client_drafts")
      .select("*", { count: "exact", head: true });

    if (totalCountError) {
      console.error("Error getting total count of drafts:", totalCountError);
      return res
        .status(500)
        .json({ error: "Failed to get total count of drafts" });
    }

    // Get filtered count
    let filteredCountQuery = supabase
      .from("client_drafts")
      .select("*", { count: "exact", head: true });

    filteredCountQuery = applyDraftFilters(filteredCountQuery);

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

    // Build main query
    let mainQuery = supabase.from("client_drafts").select("*");

    // Apply filters to main query
    mainQuery = applyDraftFilters(mainQuery);

    // Apply pagination and execute query
    const { data: drafts, error } = await mainQuery
      .range(offset, offset + limitNum - 1)
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Error fetching drafts:", error);
      return res.status(500).json({ error: "Failed to fetch drafts" });
    }

    if (!drafts || drafts.length === 0) {
      return res.json({
        drafts: [],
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

    // Collect all user IDs to fetch their details
    const creatorIds = [
      ...new Set(
        drafts.map((draft) => draft.created_by_user_id).filter(Boolean)
      ),
    ];
    const updaterIds = [
      ...new Set(
        drafts.map((draft) => draft.updated_by_user_id).filter(Boolean)
      ),
    ];
    const allUserIds = [...new Set([...creatorIds, ...updaterIds])];

    // Fetch user details for all users
    const userDetailsMap: { [key: string]: any } = {};

    for (const userId of allUserIds) {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.admin.getUserById(userId);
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

    // Transform drafts format to match client expectations and convert snake_case to camelCase
    let formattedDrafts = drafts.map((draft) => {
      // Convert snake_case to camelCase for frontend
      const camelCaseDraft = convertObjectToCamelCase(draft);

      // Add creator and updater details
      const formattedDraft = {
        ...camelCaseDraft,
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
    if (creatorFilter && creatorFilter.trim().length > 0) {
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

    if (updaterFilter && updaterFilter.trim().length > 0) {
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
    const totalPages = Math.ceil(finalCount / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    return res.status(200).json({
      drafts: formattedDrafts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount || 0,
        totalFiltered: finalCount,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    console.error("Unexpected error fetching drafts:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
