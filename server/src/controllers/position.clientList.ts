import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import { CLIENT_POSITIONS_LIST_SELECT } from "../services/position.filters.js";
import {
  formatPositionRows,
  loadPositionPage,
  readPositionListQuery,
} from "../services/position.listing.js";
import { pagingAnswer } from "../services/listPaging.js";

export const listClientPositions = async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;

    const { filters, showAllSiblings, paging } = readPositionListQuery(
      req.query,
      false
    );

    // Verify that the client exists
    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select(
        "id, company_name, client_manager, accounting_person, sales_person, last_activity_at, created_at"
      )
      .eq("id", clientId)
      .single();

    if (clientError || !client) {
      return res.status(404).json({ error: "Client not found" });
    }

    // This client's positions only (the filters here leave out the client filter)
    const page = await loadPositionPage({
      filters,
      showAllSiblings,
      paging,
      select: CLIENT_POSITIONS_LIST_SELECT,
      clientId,
      fetchError: "Failed to fetch client positions",
    });
    if (!page.ok) return res.status(page.status).json({ error: page.error });
    const { totalCount, filteredCount, positions } = page;

    const clientBlock = {
      id: client.id,
      companyName: client.company_name,
      clientManager: client.client_manager,
      accountingPerson: client.accounting_person,
      salesPerson: client.sales_person,
    };
    const answerPaging = (hasRows: boolean) =>
      pagingAnswer({
        page: paging.page,
        limit: paging.limit,
        total: totalCount,
        totalFiltered: filteredCount,
        hasRows,
      });

    if (positions.length === 0) {
      return res.json({
        positions: [],
        client: clientBlock,
        pagination: answerPaging(false),
      });
    }

    // Include clientName and convert snake_case to camelCase
    const thirtyDaysAgoClient = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const clientLastActivity = client.last_activity_at
      ? new Date(client.last_activity_at)
      : new Date(client.created_at);
    const isClientInactive = clientLastActivity < thirtyDaysAgoClient;

    const formattedPositions = await formatPositionRows(
      positions,
      (position) => ({
        clientName: position.client_name || client.company_name,
        clientIsInactive: isClientInactive,
      })
    );

    return res.json({
      positions: formattedPositions,
      client: clientBlock,
      pagination: answerPaging(true),
    });
  } catch (error) {
    console.error("Unexpected error fetching client positions:", error);
    return res.status(500).json({
      error: "An unexpected error occurred while fetching client positions",
    });
  }
};
