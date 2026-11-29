import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import { convertObjectToCamelCase } from "../services/client.case.js";

export const getLatestClientDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;

    // Get the latest draft for this user
    const { data: draft, error } = await supabase
      .from("client_drafts")
      .select("*")
      .eq("created_by_user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Error fetching draft:", error);
      return res.status(500).json({ error: "Failed to fetch draft" });
    }

    // Convert snake_case to camelCase for frontend
    let clientDraft = null;

    if (draft) {
      clientDraft = convertObjectToCamelCase(draft);
    }

    return res.status(200).json({
      draft: clientDraft,
      lastUpdated: draft?.last_updated || null,
    });
  } catch (error) {
    console.error("Unexpected error fetching draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
