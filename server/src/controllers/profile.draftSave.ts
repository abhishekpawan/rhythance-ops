import { Request, Response } from "express";
import { supabase } from "../services/profile.client.js";

export const saveProfileDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const draftData = req.body;
    const currentStep = req.body.currentStep || 1;
    const email = req.body.email || null; // Explicitly extract email

    // Check if draft already exists for this user
    const { data: existingDraft, error: checkError } = await supabase
      .from("jobseeker_profile_drafts")
      .select("id, created_at, created_by_user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (checkError) {
      console.error("Error checking for existing draft:", checkError);
      return res.status(500).json({ error: "Failed to check draft status" });
    }

    const now = new Date().toISOString();

    if (existingDraft) {
      // Update existing draft
      const { data, error } = await supabase
        .from("jobseeker_profile_drafts")
        .update({
          form_data: draftData,
          last_updated: now,
          current_step: currentStep,
          updated_at: now,
          updated_by_user_id: userId,
          email: email, // Add email field explicitly
        })
        .eq("user_id", userId);

      if (error) {
        console.error("Error updating draft:", error);
        return res.status(500).json({ error: "Failed to update draft" });
      }

      return res.status(200).json({
        success: true,
        message: "Draft updated successfully",
        lastUpdated: now,
        updatedAt: now,
        updatedByUserId: userId,
        email: email,
      });
    } else {
      // Create new draft
      const { data, error } = await supabase
        .from("jobseeker_profile_drafts")
        .insert([
          {
            user_id: userId,
            form_data: draftData,
            last_updated: now,
            current_step: currentStep,
            created_at: now,
            created_by_user_id: userId,
            updated_at: now,
            updated_by_user_id: userId,
            email: email,
          },
        ]);

      if (error) {
        console.error("Error creating draft:", error);
        return res.status(500).json({ error: "Failed to save draft" });
      }

      return res.status(200).json({
        success: true,
        message: "Draft saved successfully",
        lastUpdated: now,
        createdAt: now,
        createdByUserId: userId,
        updatedAt: now,
        updatedByUserId: userId,
        email: email,
      });
    }
  } catch (error) {
    console.error("Draft save error:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
