import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";

export const getPositionDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const { id } = req.params;

    // Get the draft by ID with client info
    const { data: draft, error } = await supabase
      .from("position_drafts")
      .select("*, clients(company_name)")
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

    // Transform to include clientName and convert snake_case to camelCase
    const clientName = draft.clients?.company_name || null;
    const { clients, ...draftData } = draft;

    // Convert snake_case to camelCase
    const formattedDraft = Object.entries(draftData).reduce(
      (acc, [key, value]) => {
        const camelKey = key.replace(/_([a-z])/g, (_, letter) =>
          letter.toUpperCase()
        );
        acc[camelKey] = value;
        return acc;
      },
      { clientName } as Record<string, any>
    );

    return res.status(200).json({
      draft: formattedDraft,
      lastUpdated: draft.last_updated || null,
    });
  } catch (error) {
    console.error("Unexpected error fetching draft by ID:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
