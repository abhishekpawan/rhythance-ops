import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";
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

    // If email has changed, check if it exists in profiles or other drafts
    if (email && email !== existingDraft.email) {
      // Check profiles
      const { data: emailExists, error: emailCheckError } = await supabaseAdmin
        .from("jobseeker_profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      if (emailCheckError) {
        console.error(
          "Error checking email existence in profiles:",
          emailCheckError
        );
      } else if (emailExists) {
        return res.status(409).json({
          error:
            "A jobseeker profile already exists with this email. Please use a different email.",
          existingProfileId: emailExists.id,
        });
      }

      // Check other drafts
      const { data: draftEmailExists, error: draftEmailCheckError } =
        await supabaseAdmin
          .from("jobseeker_profile_drafts")
          .select("id")
          .eq("email", email)
          .neq("id", id) // Exclude current draft
          .maybeSingle();

      if (draftEmailCheckError) {
        console.error(
          "Error checking email existence in drafts:",
          draftEmailCheckError
        );
      } else if (draftEmailExists) {
        return res.status(409).json({
          error: "A draft with this email already exists.",
          existingDraftId: draftEmailExists.id,
        });
      }
    }

    // Set the current timestamp
    const now = new Date().toISOString();

    // Update draft
    const { data: updatedDraft, error: updateError } = await supabaseAdmin
      .from("jobseeker_profile_drafts")
      .update({
        form_data: draftData,
        last_updated: now,
        current_step: currentStep,
        email: email, // Ensure email is updated
        updated_at: now,
        updated_by_user_id: userId,
        // Don't modify created_at and created_by_user_id on updates
      })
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
