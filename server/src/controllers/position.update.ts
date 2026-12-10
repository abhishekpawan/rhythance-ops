import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";
import { syncPositionAssignmentsDates } from "../services/position.assignments.sync.js";
import { camelToSnakeCase } from "../services/position.helpers.js";
import {
  cleanPositionPayload,
  endDateIsNotAfterStartDate,
  findMissingRequiredField,
  hasNoDocumentRequired,
  resolveSubcategoryDetails,
} from "../services/position.validation.js";
import type { PositionData, SubcategoryPositionDetailInput } from "../types.js";
import { keepKeys, POSITION_BODY_KEYS } from "../services/position.bodyKeys.js";

export const updatePosition = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const { id } = req.params;
    // Only the keys the form sends are kept (inbox 128): any other key, a column the form never sends included, is dropped
    const positionData: PositionData = keepKeys(req.body, POSITION_BODY_KEYS);

    // Create a clean copy without clientName and with fixed date fields
    const { cleanedData, detailPayload: detailPayloadPut } =
      cleanPositionPayload(positionData);

    let orderedSubcategoryDetailsPut:
      SubcategoryPositionDetailInput[] | undefined;

    // Validate dates only for non-draft positions
    if (!cleanedData.isDraft) {
      // For existing positions, we need to validate differently since they might have past start dates
      if (endDateIsNotAfterStartDate(cleanedData)) {
        return res.status(400).json({
          error: "End date must be after start date",
          field: "endDate",
        });
      }
    }

    // Ensure numberOfPositions is a number
    if (cleanedData.numberOfPositions !== undefined) {
      cleanedData.numberOfPositions = Number(cleanedData.numberOfPositions);
    }

    const subcategory = resolveSubcategoryDetails(
      cleanedData,
      detailPayloadPut
    );
    if (!subcategory.ok) {
      return res.status(400).json({ error: subcategory.error });
    }
    orderedSubcategoryDetailsPut = subcategory.orderedRows;

    // Check if position exists
    const { data: existingPosition, error: positionCheckError } = await supabase
      .from("positions")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (positionCheckError || !existingPosition) {
      return res.status(404).json({ error: "Position not found" });
    }

    // Validate required fields
    const missingField = findMissingRequiredField(cleanedData);
    if (missingField) {
      return res
        .status(400)
        .json({ error: `Missing required field: ${missingField}` });
    }

    // Check if client exists
    const { data: client, error: clientCheckError } = await supabase
      .from("clients")
      .select("id, company_name")
      .eq("id", cleanedData.client)
      .maybeSingle();

    if (clientCheckError || !client) {
      console.error("Error checking client:", clientCheckError);
      return res.status(404).json({ error: "Client not found" });
    }

    // Store client name for activity logging
    res.locals.clientName = client.company_name;

    // Validate documents required - at least one must be selected (regular positions only)
    if (hasNoDocumentRequired(cleanedData)) {
      return res.status(400).json({
        error: "At least one document must be required",
        field: "documentsRequired",
      });
    }

    // Prepare position data for database
    // Convert camelCase keys to snake_case using the helper function
    const dbPositionData: Record<string, any> = {};

    // Process each key-value pair
    Object.entries(cleanedData).forEach(([key, value]) => {
      // Convert camelCase to snake_case
      const snakeKey = camelToSnakeCase(key);
      dbPositionData[snakeKey] = value;
    });

    // Add meta fields
    dbPositionData.is_draft = false;
    dbPositionData.updated_by_user_id = userId;
    dbPositionData.updated_at = new Date().toISOString();

    // Add client_name to the database data
    dbPositionData.client_name = client.company_name;

    // Check if this position is part of a subcategory group
    const { data: posGroupData } = await supabase
      .from("positions")
      .select("subcategory_group_id")
      .eq("id", id)
      .single();
    const groupId = posGroupData?.subcategory_group_id;

    let returnedPosition = null;

    if (
      cleanedData.isSubcategory &&
      groupId &&
      orderedSubcategoryDetailsPut &&
      orderedSubcategoryDetailsPut.length > 0
    ) {
      // Fetch all existing rows in the group
      const { data: existingGroupRows } = await supabase
        .from("positions")
        .select("id, subcategory_position")
        .eq("subcategory_group_id", groupId);
      const existingMap = new Map(
        (existingGroupRows || []).map((r) => [r.subcategory_position, r.id])
      );
      const incomingTypes = new Set(
        orderedSubcategoryDetailsPut.map((d) => d.subcategoryPosition)
      );

      // Delete rows that are no longer in the incoming types
      const typesToDelete = [...existingMap.keys()].filter(
        (t) => !incomingTypes.has(t)
      );
      for (const type of typesToDelete) {
        await supabase
          .from("positions")
          .delete()
          .eq("id", existingMap.get(type));
      }

      // Update existing or Insert new
      let isFirst = true;
      for (const det of orderedSubcategoryDetailsPut) {
        const detailData = { ...dbPositionData };
        detailData.is_primary_subcategory = isFirst;
        isFirst = false;
        detailData.title = `${dbPositionData.title} - ${det.subcategoryPosition}`;
        detailData.subcategory_position = det.subcategoryPosition;
        detailData.subcategory_group_id = groupId;
        detailData.payrate_type = det.payrateType;
        detailData.number_of_positions = det.numberOfPositions;
        detailData.regular_pay_rate = det.regularPayRate;
        detailData.premium_pay_rate = det.premiumPayRate;
        detailData.markup = det.markup;
        detailData.bill_rate = det.billRate;

        if (existingMap.has(det.subcategoryPosition)) {
          const rowId = existingMap.get(det.subcategoryPosition);
          const { data: updated, error: updErr } = await supabase
            .from("positions")
            .update(detailData)
            .eq("id", rowId)
            .select()
            .single();
          if (updErr) console.error("Update subcategory error:", updErr);
          if (rowId === id) returnedPosition = updated;
        } else {
          delete detailData.id; // Crucial: remove id so Postgres generates a new one
          detailData.created_by_user_id = userId; // Required by not-null constraint on new rows
          detailData.created_at = new Date().toISOString();
          const { data: inserted, error: insErr } = await supabase
            .from("positions")
            .insert([detailData])
            .select()
            .single();
          if (insErr) console.error("Insert subcategory error:", insErr);
          if (!returnedPosition) returnedPosition = inserted;
        }
      }
    } else {
      // Normal single update
      const { data: updatedPosition, error: updateError } = await supabase
        .from("positions")
        .update(dbPositionData)
        .eq("id", id)
        .select()
        .single();

      if (updateError) {
        console.error("Error updating position:", updateError);
        return res.status(500).json({ error: "Failed to update position" });
      }
      returnedPosition = updatedPosition;
    }

    // Cascade position start_date / end_date changes to active/upcoming assignments
    const newStartDate =
      cleanedData.startDate || (cleanedData as any).start_date;
    const newEndDate =
      cleanedData.endDate !== undefined
        ? cleanedData.endDate
        : (cleanedData as any).end_date;

    if (newStartDate !== undefined || newEndDate !== undefined) {
      await syncPositionAssignmentsDates(id, newStartDate, newEndDate);

      // Refresh position data so returnedPosition has the up-to-date assigned_jobseekers array
      const { data: refreshedPosition } = await supabase
        .from("positions")
        .select()
        .eq("id", id)
        .maybeSingle();

      if (refreshedPosition) {
        returnedPosition = refreshedPosition;
      }
    }

    res.locals.updatedPosition = returnedPosition;

    return res.status(200).json({
      success: true,
      message: "Position updated successfully",
      position: returnedPosition,
    });
  } catch (error) {
    console.error("Unexpected error updating position:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
