import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";

/**
 * @route DELETE /api/jobseekers/drafts/:id
 * @desc Delete a jobseeker profile draft
 * @access Private (Admin, Recruiter)
 */
export const deleteJobseekerDraft = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Check if draft exists (without user check)
    const { data: existingDraft, error: checkError } = await supabaseAdmin
      .from("jobseeker_profile_drafts")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (checkError) {
      console.error("Error checking draft:", checkError);
      return res.status(500).json({ error: "Failed to verify draft" });
    }

    if (!existingDraft) {
      return res.status(404).json({ error: "Draft not found" });
    }

    // Delete draft (without user check)
    const { error: deleteError } = await supabaseAdmin
      .from("jobseeker_profile_drafts")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("Error deleting draft:", deleteError);
      return res.status(500).json({ error: "Failed to delete draft" });
    }

    return res.status(200).json({
      message: "Draft deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Unexpected error deleting draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
