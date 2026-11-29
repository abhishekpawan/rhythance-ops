import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import { convertObjectToCamelCase } from "../services/client.case.js";
import { draftColumns } from "../services/client.draftColumns.js";
import { ClientData } from "../types.js";
import { v4 as uuidv4 } from "uuid";

export const createClientDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const clientData: Partial<ClientData> = req.body;

    // Generate a new UUID for the draft
    const draftId = uuidv4();

    // Convert client data to snake_case for database
    const dbDraftData = draftColumns(clientData);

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
    res.locals.newDraft = newDraft;

    return res.status(201).json({
      success: true,
      message: "Draft created successfully",
      draft: convertObjectToCamelCase(newDraft),
      lastUpdated: newDraft.last_updated,
    });
  } catch (error) {
    console.error("Unexpected error creating draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
