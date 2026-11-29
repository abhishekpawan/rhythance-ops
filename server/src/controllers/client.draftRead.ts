import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import { convertObjectToCamelCase } from "../services/client.case.js";

export const getClientDraftById = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const { id } = req.params;

    // Get the draft by ID
    const { data: draft, error } = await supabase
      .from("client_drafts")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Error fetching draft by ID:", error);
      return res.status(500).json({ error: "Failed to fetch draft" });
    }

    if (!draft) {
      return res.status(404).json({ error: "Draft not found" });
    }

    // Make sure the draft belongs to the user
    if (draft.created_by_user_id !== userId) {
      return res
        .status(403)
        .json({ error: "You do not have permission to access this draft" });
    }

    // Convert snake_case to camelCase for frontend
    const clientDraft = convertObjectToCamelCase(draft);

    return res.status(200).json({
      draft: clientDraft,
      lastUpdated: draft.last_updated || null,
    });
  } catch (error) {
    console.error("Unexpected error fetching draft by ID:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
