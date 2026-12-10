import { Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { supabase } from "../services/position.client.js";
import { camelToSnakeCase } from "../services/position.helpers.js";
import { cleanDraftPayload } from "../services/positionDraft.helpers.js";
import type { PositionData } from "../types.js";
import { DRAFT_BODY_KEYS, keepKeys } from "../services/position.bodyKeys.js";

export const updatePositionDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    // Only the keys the form sends are kept (inbox 128): any other key, a column the form never sends included, is dropped
    const positionData: Partial<PositionData> = keepKeys(
      req.body,
      DRAFT_BODY_KEYS
    );
    const { id } = req.params;

    // Remove clientName as it's not in the database schema
    const { clientName, ...positionDataWithoutClientName } = positionData;

    // Validate client if provided
    let client = null;
    if (positionDataWithoutClientName.client) {
      const { data: clientData, error: clientError } = await supabase
        .from("clients")
        .select("id, company_name")
        .eq("id", positionDataWithoutClientName.client)
        .maybeSingle();

      if (clientError) {
        console.error("Error checking client:", clientError);
        return res.status(500).json({ error: "Failed to validate client" });
      }

      if (!clientData) {
        return res.status(400).json({ error: "Invalid client ID" });
      }

      client = clientData;
    }

    // Store data for activity logging
    res.locals.draftData = positionDataWithoutClientName;
    res.locals.clientName = client?.company_name;

    const dataWithNullDates = cleanDraftPayload(positionDataWithoutClientName);

    // Check if we're updating an existing draft or creating a new one
    if (id) {
      // Check if the draft exists
      const { data: existingDraft, error: draftCheckError } = await supabase
        .from("position_drafts")
        .select("id, created_by_user_id")
        .eq("id", id)
        .maybeSingle();

      if (draftCheckError) {
        console.error("Error checking for existing draft:", draftCheckError);
        return res.status(500).json({ error: "Failed to check draft status" });
      }

      // Drafts are shared (inbox 129): any caller the route lets in saves over any draft
      if (!existingDraft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      // Prepare update data with timestamps
      const updateData = {
        ...dataWithNullDates,
        is_draft: true,
        updated_at: new Date().toISOString(),
        updated_by_user_id: userId,
        last_updated: new Date().toISOString(),
      };

      // Convert camelCase to snake_case for database
      const dbUpdateData = Object.entries(updateData).reduce(
        (acc, [key, value]) => {
          const snakeKey = camelToSnakeCase(key);
          acc[snakeKey] = value;
          return acc;
        },
        {} as Record<string, any>
      );

      // The maker stays the person who made the draft: a maker named in the body is ignored
      delete dbUpdateData.created_by_user_id;

      // Add client_name if client is provided
      if (client) {
        dbUpdateData.client_name = client.company_name;
      }

      // Update the draft
      const { data: updatedDraft, error: updateError } = await supabase
        .from("position_drafts")
        .update(dbUpdateData)
        .eq("id", id)
        .select()
        .single();

      if (updateError) {
        console.error("Error updating draft:", updateError);
        return res.status(500).json({ error: "Failed to update draft" });
      }

      // Store updated draft for activity logging
      res.locals.savedDraft = updatedDraft;

      return res.status(200).json({
        success: true,
        message: "Draft updated successfully",
        draft: updatedDraft,
        lastUpdated: updatedDraft.last_updated,
      });
    } else {
      // Creating a new draft
      // Generate a new UUID for the draft
      const draftId = uuidv4();

      // Convert position data to snake_check for database
      const dbDraftData = Object.entries(dataWithNullDates).reduce(
        (acc, [key, value]) => {
          const snakeKey = camelToSnakeCase(key);
          acc[snakeKey] = value;
          return acc;
        },
        {} as Record<string, any>
      );

      // Add required fields
      dbDraftData.id = draftId;
      dbDraftData.is_draft = true;
      dbDraftData.created_by_user_id = userId;
      dbDraftData.updated_by_user_id = userId;
      dbDraftData.created_at = new Date().toISOString();
      dbDraftData.updated_at = new Date().toISOString();
      dbDraftData.last_updated = new Date().toISOString();

      // Add client_name if client is provided
      if (client) {
        dbDraftData.client_name = client.company_name;
      }

      // Insert new draft
      const { data: newDraft, error: insertError } = await supabase
        .from("position_drafts")
        .insert([dbDraftData])
        .select()
        .single();

      if (insertError) {
        console.error("Error creating draft:", insertError);
        return res.status(500).json({ error: "Failed to create draft" });
      }

      // Store new draft for activity logging
      res.locals.savedDraft = newDraft;

      return res.status(201).json({
        success: true,
        message: "Draft created successfully",
        draft: newDraft,
        lastUpdated: newDraft.last_updated,
      });
    }
  } catch (error) {
    console.error("Unexpected error saving draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
