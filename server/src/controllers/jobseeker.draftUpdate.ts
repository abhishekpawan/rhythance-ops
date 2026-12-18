import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";
import { emailTakenAnswer } from "../services/jobseeker.emailOwner.js";
import { draftChangeColumns } from "../services/jobseeker.draftRow.js";
import { canAccessProfile } from "../services/jobseeker.helpers.js";

/**
 * @route PUT /api/jobseekers/drafts/:id
 * @desc Update a jobseeker profile draft
 * @access Private (Admin, Recruiter)
 */
export const updateJobseekerDraft = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const draftData = req.body;
    const currentStep = draftData.currentStep || 1;

    // Extract email explicitly from both form data and top-level data
    let email = draftData.email || null;
    if (!email && draftData.form_data && draftData.form_data.email) {
      email = draftData.form_data.email;
    }

    // Check if draft exists
    const { data: existingDraft, error: checkError } = await supabaseAdmin
      .from("jobseeker_profile_drafts")
      .select("id, email, created_at, created_by_user_id, user_id")
      .eq("id", id)
      .maybeSingle();

    if (checkError) {
      console.error("Error checking draft:", checkError);
      return res.status(500).json({ error: "Failed to verify draft" });
    }

    if (!existingDraft) {
      return res.status(404).json({ error: "Draft not found" });
    }

    // Staff can edit any draft; others only drafts they created or that are theirs.
    if (
      !canAccessProfile(req.user, existingDraft.user_id) &&
      !canAccessProfile(req.user, existingDraft.created_by_user_id)
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    // If email has changed, check if it exists in profiles or other drafts (excluding this draft)
    if (email && email !== existingDraft.email) {
      const taken = await emailTakenAnswer(email, id);
      if (taken) return res.status(409).json(taken);
    }

    // Set the current timestamp
    const now = new Date().toISOString();

    // Update draft
    const { data: updatedDraft, error: updateError } = await supabaseAdmin
      .from("jobseeker_profile_drafts")
      // (created_at and created_by_user_id are not touched on a change)
      .update(draftChangeColumns(userId, draftData, currentStep, email, now))
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating draft:", updateError);
      return res.status(500).json({ error: "Failed to update draft" });
    }

    return res.status(200).json({
      message: "Draft updated successfully",
      draft: {
        id: updatedDraft.id,
        lastUpdated: updatedDraft.last_updated,
        currentStep: updatedDraft.current_step,
        email: updatedDraft.email,
        createdAt: updatedDraft.created_at,
        createdByUserId: updatedDraft.created_by_user_id,
        updatedAt: updatedDraft.updated_at,
        updatedByUserId: updatedDraft.updated_by_user_id,
      },
    });
  } catch (error) {
    console.error("Unexpected error updating draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
