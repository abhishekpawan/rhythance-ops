import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import {
  camelToSnakeCase,
  convertObjectToCamelCase,
} from "../services/client.case.js";
import { ClientData } from "../types.js";
import { v4 as uuidv4 } from "uuid";

export const saveClientDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const clientData: Partial<ClientData> = req.body;
    const { id } = req.params;

    // Check if we're updating an existing draft or creating a new one
    if (id) {
      // Check if the draft exists
      const { data: existingDraft, error: draftCheckError } = await supabase
        .from("client_drafts")
        .select("id, created_by_user_id")
        .eq("id", id)
        .maybeSingle();

      if (draftCheckError) {
        console.error("Error checking for existing draft:", draftCheckError);
        return res.status(500).json({ error: "Failed to check draft status" });
      }

      // If draft doesn't exist or doesn't belong to the user
      if (!existingDraft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      // Prepare update data with timestamps
      const updateData = {
        ...clientData,
        is_draft: true,
        updated_at: new Date().toISOString(),
        updated_by_user_id: userId,
        last_updated: new Date().toISOString(),
      };

      // Convert camelCase to snake_case for database
      const dbUpdateData = Object.entries(updateData).reduce(
        (acc, [key, value]) => {
          // Convert camelCase to snake_case using the helper function
          const snakeKey = camelToSnakeCase(key);
          acc[snakeKey] = value;
          return acc;
        },
        {} as Record<string, any>
      );

      // Safely slice and uppercase short_code to prevent database length constraint exceptions
      if (typeof dbUpdateData.short_code === "string") {
        dbUpdateData.short_code = dbUpdateData.short_code
          .trim()
          .toUpperCase()
          .slice(0, 5);
      }

      // Update the draft
      const { data: updatedDraft, error: updateError } = await supabase
        .from("client_drafts")
        .update(dbUpdateData)
        .eq("id", id)
        .select()
        .single();

      if (updateError) {
        console.error("Error updating draft:", updateError);
        return res.status(500).json({ error: "Failed to update draft" });
      }

      // Store draft data for activity logging
      res.locals.updatedDraft = updatedDraft;

      return res.status(200).json({
        success: true,
        message: "Draft updated successfully",
        draft: convertObjectToCamelCase(updatedDraft),
      });
    } else {
      // Creating a new draft
      // Generate a new UUID for the draft
      const draftId = uuidv4();

      // Convert client data to snake_case for database
      const dbDraftData = Object.entries(clientData).reduce(
        (acc, [key, value]) => {
          // Convert camelCase to snake_case using the helper function
          const snakeKey = camelToSnakeCase(key);
          acc[snakeKey] = value;
          return acc;
        },
        {} as Record<string, any>
      );

      // Safely slice and uppercase short_code to prevent database length constraint exceptions
      if (typeof dbDraftData.short_code === "string") {
        dbDraftData.short_code = dbDraftData.short_code
          .trim()
          .toUpperCase()
          .slice(0, 5);
      }

      // Add required fields
      dbDraftData.id = draftId;
      dbDraftData.is_draft = true;
      dbDraftData.created_by_user_id = userId;
      dbDraftData.updated_by_user_id = userId;
      dbDraftData.created_at = new Date().toISOString();
      dbDraftData.updated_at = new Date().toISOString();
      dbDraftData.last_updated = new Date().toISOString();

      // Insert new draft
      const { data: newDraft, error: insertError } = await supabase
        .from("client_drafts")
        .insert([dbDraftData])
        .select()
        .single();

      if (insertError) {
        console.error("Error creating draft:", insertError);
        return res.status(500).json({ error: "Failed to create draft" });
      }

      // Store draft data for activity logging
      res.locals.updatedDraft = newDraft;

      return res.status(201).json({
        success: true,
        message: "Draft created successfully",
        draft: convertObjectToCamelCase(newDraft),
      });
    }
  } catch (error) {
    console.error("Unexpected error saving draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
