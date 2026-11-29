import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import { convertObjectToCamelCase } from "../services/client.case.js";
import { applyClientFilters, queryText } from "../services/client.filters.js";
import { positiveWhole } from "../services/client.paging.js";

export const getClients = async (req: Request, res: Response) => {
  try {
    // Extract pagination and filter parameters from query. A text that is not text (sent twice) counts as empty, and
    // a page or size that is not a whole number of 1 or more is the default.
    const text = (name: string) => queryText(req.query[name]);
    const filters = {
      searchTerm: text("searchTerm"),
      companyNameFilter: text("companyNameFilter"),
      shortCodeFilter: text("shortCodeFilter"),
      listNameFilter: text("listNameFilter"),
      contactFilter: text("contactFilter"),
      emailFilter: text("emailFilter"),
      mobileFilter: text("mobileFilter"),
      paymentMethodFilter: text("paymentMethodFilter"),
      paymentCycleFilter: text("paymentCycleFilter"),
    };

    const pageNum = positiveWhole(req.query.page, 1);
    const limitNum = positiveWhole(req.query.limit, 10);
    const offset = (pageNum - 1) * limitNum;

    // Build the base query
    let baseQuery = supabase.from("clients").select("*");

    // Apply all filters at database level
    baseQuery = applyClientFilters(baseQuery, filters);

    // Get total count (unfiltered)
    const { count: totalCount, error: countError } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true });

    if (countError) {
      console.error("Error getting total count:", countError);
      return res
        .status(500)
        .json({ error: "Failed to get total count of clients" });
    }

    // Get filtered count
    let countQuery = supabase
      .from("clients")
      .select("*", { count: "exact", head: true });

    countQuery = applyClientFilters(countQuery, filters);

    const { count: filteredCount, error: filteredCountError } =
      await countQuery;

    if (filteredCountError) {
      console.error("Error getting filtered count:", filteredCountError);
      return res
        .status(500)
        .json({ error: "Failed to get filtered count of clients" });
    }

    // Apply pagination and execute main query
    const { data: clients, error } = await baseQuery
      .range(offset, offset + limitNum - 1)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching clients:", error);
      return res.status(500).json({ error: "Failed to fetch clients" });
    }

    if (!clients || clients.length === 0) {
      return res.json({
        clients: [],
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

    // Calculate pagination metadata
    const totalFiltered = filteredCount || 0;
    const totalPages = Math.ceil(totalFiltered / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    // Convert snake_case to camelCase for frontend and compute inactivity
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const formattedClients = clients.map((client) => {
      const converted = convertObjectToCamelCase(client);
      const lastActivity = converted.lastActivityAt
        ? new Date(converted.lastActivityAt)
        : new Date(converted.createdAt);
      converted.isInactive = lastActivity < thirtyDaysAgo;
      return converted;
    });

    return res.status(200).json({
      clients: formattedClients,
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
    console.error("Unexpected error fetching clients:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
