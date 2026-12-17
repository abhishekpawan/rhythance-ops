import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";

/**
 * @route PUT /api/jobseekers/profile/:id/activate
 * @desc Explicitly update the last_activity_at timestamp to mark jobseeker as active
 * @access Public (Owner, Admin, Recruiter)
 */
export const activateJobseeker = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get current profile
    const { data: currentProfile, error: fetchError } = await supabaseAdmin
      .from("jobseeker_profiles")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError) {
      console.error("Error fetching current profile:", fetchError);
      if (fetchError.code === "PGRST116") {
        return res.status(404).json({ error: "Profile not found" });
      }
      return res.status(500).json({ error: "Failed to fetch profile" });
    }

    res.locals.currentProfile = currentProfile;

    // Force update of last_activity_at
    const { error } = await supabaseAdmin
      .from("jobseeker_profiles")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      console.error("Error activating profile:", error);
      return res
        .status(500)
        .json({ error: "Failed to mark profile as active" });
    }

    res.json({ message: "Profile marked as active successfully" });
  } catch (error) {
    console.error("Unexpected error activating jobseeker:", error);
    res.status(500).json({
      error: "An unexpected error occurred while activating the profile",
    });
  }
};
