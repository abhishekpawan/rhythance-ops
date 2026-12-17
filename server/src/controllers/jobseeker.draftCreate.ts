import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";

/**
 * @route POST /api/jobseekers/drafts
 * @desc Create a new jobseeker profile draft
 * @access Public (Owner, Admin, Recruiter)
 */
export const createJobseekerDraft = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const draftData = req.body;
    const currentStep = draftData.currentStep || 1;

    // Extract email explicitly from both form data and top-level data
    let email = draftData.email || null;
    if (!email && draftData.form_data && draftData.form_data.email) {
      email = draftData.form_data.email;
    }

    // Check if user already has a draft (by user_id)
    const { data: existingUserDraft, error: userDraftCheckError } =
      await supabaseAdmin
        .from("jobseeker_profile_drafts")
        .select("id, email")
        .eq("user_id", userId)
        .maybeSingle();

    if (userDraftCheckError) {
      console.error(
        "Error checking for user's existing draft:",
        userDraftCheckError
      );
      return res.status(500).json({ error: "Failed to check draft status" });
    }

    // If user already has a draft, update it instead of creating a new one
    if (existingUserDraft) {
      const now = new Date().toISOString();

      // If email has changed, check if it exists in profiles or other drafts
      if (email && email !== existingUserDraft.email) {
        // Check profiles
        const { data: emailExists, error: emailCheckError } =
          await supabaseAdmin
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

        // Check other drafts (excluding current user's draft)
        const { data: draftEmailExists, error: draftEmailCheckError } =
          await supabaseAdmin
            .from("jobseeker_profile_drafts")
            .select("id")
            .eq("email", email)
            .neq("id", existingUserDraft.id)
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

      // Update existing draft
      const { data: updatedDraft, error: updateError } = await supabaseAdmin
        .from("jobseeker_profile_drafts")
        .update({
          form_data: draftData,
          last_updated: now,
          current_step: currentStep,
          email: email,
          updated_at: now,
          updated_by_user_id: userId,
        })
        .eq("id", existingUserDraft.id)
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
    }

    // If no existing draft, check if email exists in profiles or other drafts
    if (email) {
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

      // Check if the email exists in another draft (not the current user's)
      const { data: draftEmailExists, error: draftEmailCheckError } =
        await supabaseAdmin
          .from("jobseeker_profile_drafts")
          .select("id")
          .eq("email", email)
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

    // Create new draft with tracking fields
    const { data: newDraft, error } = await supabaseAdmin
      .from("jobseeker_profile_drafts")
      .insert([
        {
          user_id: userId,
          form_data: draftData,
          last_updated: now,
          current_step: currentStep,
          email: email, // Ensure email is saved
          created_at: now,
          created_by_user_id: userId,
          updated_at: now,
          updated_by_user_id: userId,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Error creating draft:", error);
      return res.status(500).json({ error: "Failed to create draft" });
    }

    return res.status(201).json({
      message: "Draft created successfully",
      draft: {
        id: newDraft.id,
        lastUpdated: newDraft.last_updated,
        currentStep: newDraft.current_step,
        email: newDraft.email,
        createdAt: newDraft.created_at,
        createdByUserId: newDraft.created_by_user_id,
        updatedAt: newDraft.updated_at,
        updatedByUserId: newDraft.updated_by_user_id,
      },
    });
  } catch (error) {
    console.error("Unexpected error creating draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
