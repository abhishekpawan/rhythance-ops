import { Request, Response } from "express";
import crypto from "node:crypto";
import { supabase } from "../services/position.client.js";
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

export const createPosition = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    // Only the keys the form sends are kept (inbox 128): any other key, a column the form never sends included, is dropped
    const positionData: PositionData = keepKeys(req.body, POSITION_BODY_KEYS);

    // Create a clean copy without clientName and with fixed date fields
    const { cleanedData, detailPayload } = cleanPositionPayload(positionData);

    let orderedSubcategoryDetails: SubcategoryPositionDetailInput[] | undefined;

    // Validate date values
    if (endDateIsNotAfterStartDate(cleanedData)) {
      return res.status(400).json({
        error: "End date must be after start date",
        field: "endDate",
      });
    }

    // Ensure numberOfPositions is a number
    if (cleanedData.numberOfPositions !== undefined) {
      cleanedData.numberOfPositions = Number(cleanedData.numberOfPositions);
    }

    const subcategory = resolveSubcategoryDetails(cleanedData, detailPayload);
    if (!subcategory.ok) {
      return res.status(400).json({ error: subcategory.error });
    }
    orderedSubcategoryDetails = subcategory.orderedRows;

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
    dbPositionData.created_by_user_id = userId;
    dbPositionData.updated_by_user_id = userId;

    // Add client_name to the database data
    dbPositionData.client_name = client.company_name;

    let insertData: any[] = [];
    let newGroupId: string | null = null;
    if (
      cleanedData.isSubcategory &&
      orderedSubcategoryDetails &&
      orderedSubcategoryDetails.length > 0
    ) {
      newGroupId = crypto.randomUUID();
      let isFirst = true;
      insertData = orderedSubcategoryDetails.map((det) => {
        const detailData = { ...dbPositionData };
        detailData.is_primary_subcategory = isFirst;
        isFirst = false;
        detailData.title = `${dbPositionData.title} - ${det.subcategoryPosition}`;
        detailData.subcategory_position = det.subcategoryPosition;
        detailData.subcategory_group_id = newGroupId;
        detailData.payrate_type = det.payrateType;
        detailData.number_of_positions = det.numberOfPositions;
        detailData.regular_pay_rate = det.regularPayRate;
        detailData.premium_pay_rate = det.premiumPayRate;
        detailData.markup = det.markup;
        detailData.bill_rate = det.billRate;
        return detailData;
      });
    } else {
      insertData = [dbPositionData];
    }

    // Insert position into database
    const { data: newPositions, error: insertError } = await supabase
      .from("positions")
      .insert(insertData)
      .select();

    if (insertError || !newPositions || newPositions.length === 0) {
      console.error("Error creating position:", insertError);
      return res.status(500).json({ error: "Failed to create position" });
    }

    const newPosition = newPositions[0]; // returning first one for frontend references
    res.locals.newPosition = newPosition;

    return res.status(201).json({
      success: true,
      message: "Position created successfully",
      position: newPosition,
    });
  } catch (error) {
    console.error("Unexpected error creating position:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
