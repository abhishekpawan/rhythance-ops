import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import {
  syncAssignedJobseekers,
  updatePositionAssignedJobseekers,
} from "../services/position.assignments.sync.js";
import type { SubcategoryPositionDetailInput } from "../types.js";

export const getPosition = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get position from the database with client info
    const { data: position, error } = await supabase
      .from("positions")
      .select("*, clients(company_name)")
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching position:", error);
      return res.status(404).json({ error: "Position not found" });
    }

    // Transform to include clientName
    const clientName = position.clients?.company_name || null;
    const { clients, ...positionData } = position;

    // Sync assigned_jobseekers with active assignments from position_candidate_assignments table
    const activeJobseekers = await syncAssignedJobseekers(id);
    if (
      JSON.stringify(positionData.assigned_jobseekers || []) !==
      JSON.stringify(activeJobseekers)
    ) {
      await updatePositionAssignedJobseekers(id);
      positionData.assigned_jobseekers = activeJobseekers;
    }

    let subcategoryPositionDetails:
      SubcategoryPositionDetailInput[] | undefined;
    if (positionData.is_subcategory && positionData.subcategory_group_id) {
      const { data: detailRows, error: detErr } = await supabase
        .from("positions")
        .select("*")
        .eq("subcategory_group_id", positionData.subcategory_group_id);

      if (detErr) {
        console.error("Error fetching subcategory positions:", detErr);
      } else if (detailRows && detailRows.length > 0) {
        subcategoryPositionDetails = detailRows.map((row) => ({
          subcategoryPosition: row.subcategory_position,
          payrateType: row.payrate_type,
          numberOfPositions: row.number_of_positions,
          regularPayRate: row.regular_pay_rate,
          premiumPayRate: row.premium_pay_rate,
          markup: row.markup,
          billRate: row.bill_rate,
        }));

        // Fix title to not include the suffix for the edit form
        if (positionData.title.includes(" - ")) {
          positionData.title = positionData.title.split(" - ")[0];
        }
      }
    }

    return res.status(200).json({
      ...positionData,
      clientName,
      ...(subcategoryPositionDetails !== undefined
        ? { subcategoryPositionDetails }
        : {}),
    });
  } catch (error) {
    console.error("Unexpected error fetching position:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
