import { Request, Response } from "express";
import { POSITIONS_LIST_SELECT } from "../services/position.filters.js";
import {
  formatPositionRows,
  inactiveClientsOf,
  loadPositionPage,
  readPositionListQuery,
} from "../services/position.listing.js";
import { pagingAnswer } from "../services/listPaging.js";

export const listPositions = async (req: Request, res: Response) => {
  try {
    const { filters, showAllSiblings, paging } = readPositionListQuery(
      req.query,
      true
    );

    const page = await loadPositionPage({
      filters,
      showAllSiblings,
      paging,
      select: POSITIONS_LIST_SELECT,
      fetchError: "Failed to fetch positions",
    });
    if (!page.ok) return res.status(page.status).json({ error: page.error });
    const { totalCount, filteredCount, positions } = page;

    const answerPaging = (hasRows: boolean) =>
      pagingAnswer({
        page: paging.page,
        limit: paging.limit,
        total: totalCount,
        totalFiltered: filteredCount,
        hasRows,
      });

    if (positions.length === 0) {
      return res.json({ positions: [], pagination: answerPaging(false) });
    }

    // Batch fetch client last_activity_at for inactivity check
    const clientInactiveMap = await inactiveClientsOf(positions);

    // Include clientName and convert snake_case to camelCase
    const formattedPositions = await formatPositionRows(
      positions,
      (position) => ({
        clientName: position.client_name || null,
        clientIsInactive: clientInactiveMap.get(position.client) || false,
      })
    );

    return res.json({
      positions: formattedPositions,
      pagination: answerPaging(true),
    });
  } catch (error) {
    console.error("Unexpected error fetching positions:", error);
    return res.status(500).json({
      error: "An unexpected error occurred while fetching positions",
    });
  }
};
