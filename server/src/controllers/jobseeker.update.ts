import { Request, Response } from "express";
import { isFeatureEnabled } from "../services/featureFlags.js";
import { sendDocumentsToAiCheck } from "../services/aiVerification.js";
import { withoutStaffOnlyFields } from "../utils/jobseekerStaffFields.js";
import {
  isJobseekerWriter,
  statusAfterUpdate,
} from "../routes/jobseekerAccess.js";
import { supabaseAdmin } from "../services/jobseeker.client.js";
import type { DocumentRecord } from "../services/jobseeker.types.js";
import { canAccessProfile } from "../services/jobseeker.helpers.js";
import { getRequiredDocumentValidationError } from "../services/jobseeker.validation.js";
import { renewChangedDocumentIds } from "../services/jobseeker.documents.js";
import { buildProfileUpdateData } from "../services/jobseeker.updateData.js";

/**
 * @route PUT /api/jobseekers/:id/update
 * @desc Update a jobseeker profile
 * @access Public (Owner, Admin, Recruiter)
 */
export const updateJobseekerProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    let profileData = req.body;

    // First check if the profile exists
    const { data: existingProfile, error: fetchError } = await supabaseAdmin
      .from("jobseeker_profiles")
      .select("id, user_id, email")
      .eq("id", id)
      .single();

    if (fetchError) {
      console.error("Error fetching profile for update:", fetchError);
      if (fetchError.code === "PGRST116") {
        return res.status(404).json({ error: "Profile not found" });
      }
      return res
        .status(500)
        .json({ error: "Failed to verify profile existence" });
    }

    if (!canAccessProfile(req.user, existingProfile.user_id)) {
      return res.status(403).json({ error: "Access denied" });
    }

    if (!existingProfile) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // The profile's owner ignores the staff-only fields (employee number, pay and payment, overtime): inbox 159
    if (!isJobseekerWriter(req.user)) {
      profileData = withoutStaffOnlyFields(profileData);
      req.body = profileData;
    }

    // Check if updated email already exists in another profile
    if (profileData.email && profileData.email !== existingProfile.email) {
      const { data: emailExists, error: emailCheckError } = await supabaseAdmin
        .from("jobseeker_profiles")
        .select("id")
        .eq("email", profileData.email)
        .neq("id", id) // Exclude the current profile
        .maybeSingle();

      if (emailCheckError) {
        console.error("Error checking email uniqueness:", emailCheckError);
        return res
          .status(500)
          .json({ error: "Failed to validate email uniqueness" });
      }

      if (emailExists) {
        return res.status(409).json({
          error: "A profile with this email already exists",
          field: "email",
        });
      }
    }

    // Get current profile documents and verification status to compare with updated documents
    const { data: currentProfile, error: docFetchError } = await supabaseAdmin
      .from("jobseeker_profiles")
      .select("documents, verification_status, sin_number")
      .eq("id", id)
      .single();

    if (docFetchError) {
      console.error("Error fetching current documents:", docFetchError);
      // Continue with update, but log the error
    }

    // Handle document IDs - update IDs only when document path changes
    if (profileData.documents && currentProfile?.documents) {
      profileData.documents = renewChangedDocumentIds(
        profileData.documents,
        currentProfile.documents
      );
    }

    const effectiveDocuments = (profileData.documents ||
      currentProfile?.documents) as DocumentRecord[] | undefined;
    const effectiveSinNumber =
      typeof profileData.sinNumber === "string"
        ? profileData.sinNumber
        : currentProfile?.sin_number;
    const documentValidationError = getRequiredDocumentValidationError(
      effectiveDocuments,
      effectiveSinNumber,
      await isFeatureEnabled("jobseeker_profile_godspeed_rules")
    );
    if (documentValidationError) {
      return res.status(400).json({ error: documentValidationError });
    }

    const updateData = buildProfileUpdateData(profileData);

    // A rejected profile (any caller) and a verified one (saved by its own jobseeker) go back to pending for a new
    // review; the rejection_reason is kept so recruiters can see why it was rejected (inbox 167, `statusAfterUpdate`)
    const nextStatus = statusAfterUpdate(
      req.user,
      currentProfile?.verification_status
    );
    if (nextStatus) updateData.verification_status = nextStatus;

    // Always update the updated_at timestamp
    updateData.updated_at = new Date().toISOString();

    // Update the profile in the database
    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from("jobseeker_profiles")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating profile:", updateError);
      return res.status(500).json({ error: "Failed to update profile" });
    }

    // Store the updated profile for activity logging
    res.locals.updatedProfile = updatedProfile;

    // Send the documents to the AI document check in the background (see services/aiVerification.ts)
    if (Array.isArray(updateData.documents)) {
      void sendDocumentsToAiCheck(
        {
          id,
          user_id: existingProfile.user_id,
          documents: updateData.documents,
        },
        req.headers.authorization
      );
    }

    // Return response immediately without waiting for AI verification
    res.json({
      message: "Profile updated successfully",
      profile: updatedProfile,
    });
  } catch (error) {
    console.error("Unexpected error updating jobseeker profile:", error);
    res.status(500).json({
      error: "An unexpected error occurred while updating the profile",
    });
  }
};
