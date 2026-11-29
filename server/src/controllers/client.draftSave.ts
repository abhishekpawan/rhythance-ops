import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import {
  camelToSnakeCase,
  convertObjectToCamelCase,
} from "../services/client.case.js";
import { ClientData } from "../types.js";

export const saveClientDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const clientData: Partial<ClientData> = req.body;
    const { id } = req.params;

    // Check if the draft exists
    const { data: existingDraft, error: draftCheckError } = await supabase
      .from("client_drafts")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (draftCheckError) {
      console.error("Error checking for existing draft:", draftCheckError);
      return res.status(500).json({ error: "Failed to check draft status" });
    }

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

    // Convert camelCase to snake_case for database. Drafts are shared (inbox 94): whoever may save one saves any
    // draft, and its creator stays the one who made it, so a creator named in the body is left out, however spelled.
    const dbUpdateData = Object.entries(updateData).reduce(
      (acc, [key, value]) => {
        // Convert camelCase to snake_case using the helper function
        const snakeKey = camelToSnakeCase(key);
        if (snakeKey !== "created_by_user_id") acc[snakeKey] = value;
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
  } catch (error) {
    console.error("Unexpected error saving draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
