import { Request, Response } from "express";
import { supabase } from "../services/profile.client.js";

export const getProfileDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;

    // Get draft from database
    const { data, error } = await supabase
      .from("jobseeker_profile_drafts")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error && error.code !== "PGRST116") {
      // PGRST116 is "not found"
      console.error("Error fetching draft:", error);
      return res.status(500).json({ error: "Failed to fetch draft" });
    }

    // Prepare draft data with ID included inside the draft object
    const draftData = data
      ? {
          ...data.form_data,
          id: data.id, // Include the ID inside the draft object
        }
      : null;

    return res.status(200).json({
      draft: draftData,
      currentStep: data ? data.current_step : 1,
      lastUpdated: data ? data.last_updated : null,
      // Include tracking fields in response
      createdAt: data ? data.created_at : null,
      createdByUserId: data ? data.created_by_user_id : null,
      updatedAt: data ? data.updated_at : null,
      updatedByUserId: data ? data.updated_by_user_id : null,
    });
  } catch (error) {
    console.error("Draft fetch error:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
