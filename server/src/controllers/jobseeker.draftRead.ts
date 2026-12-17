import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";

/**
 * @route GET /api/jobseekers/drafts/:id
 * @desc Get a specific jobseeker profile draft
 * @access Private (Admin, Recruiter)
 */
export const getJobseekerDraft = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get draft by ID
    const { data: draft, error } = await supabaseAdmin
      .from("jobseeker_profile_drafts")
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

    return res.status(200).json({
      draft: draft.form_data,
      currentStep: draft.current_step,
      lastUpdated: draft.last_updated,
      email: draft.email,
    });
  } catch (error) {
    console.error("Unexpected error fetching draft by ID:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
