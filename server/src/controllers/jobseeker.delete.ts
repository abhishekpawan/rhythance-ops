import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";

/**
 * @route DELETE /api/jobseekers/:id
 * @desc Delete a specific jobseeker profile
 * @access Private (Admin, Recruiter)
 */
export const deleteJobseekerProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // First, get the jobseeker profile for activity logging
    const { data: jobseekerProfile, error: fetchError } = await supabaseAdmin
      .from("jobseeker_profiles")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError && fetchError.code !== "PGRST116") {
      console.error("Error fetching jobseeker profile:", fetchError);
      return res
        .status(500)
        .json({ error: "Failed to fetch jobseeker profile" });
    }

    if (!jobseekerProfile) {
      return res.status(404).json({ error: "Jobseeker profile not found" });
    }

    // Store the profile for activity logging
    res.locals.jobseekerProfile = jobseekerProfile;

    // Delete the jobseeker profile
    const { error: deleteError } = await supabaseAdmin
      .from("jobseeker_profiles")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("Error deleting profile from database:", deleteError);
      return res
        .status(500)
        .json({ error: "Failed to delete jobseeker profile" });
    }

    // Update the user metadata to set hasProfile to false
    try {
      // Get existing user metadata to preserve other fields
      const { data: userData, error: userDataError } =
        await supabaseAdmin.auth.admin.getUserById(jobseekerProfile.user_id);

      if (!userDataError && userData?.user) {
        const existingUserMetadata = userData.user.user_metadata || {};

        // Create merged metadata with hasProfile set to false
        const mergedMetadata = {
          ...existingUserMetadata,
          hasProfile: false,
        };

        // Update user metadata with merged data
        const { error: metadataError } =
          await supabaseAdmin.auth.admin.updateUserById(
            jobseekerProfile.user_id,
            {
              user_metadata: mergedMetadata,
            }
          );

        if (metadataError) {
          console.error(
            "Error updating user metadata to remove hasProfile flag:",
            metadataError
          );
        } else {
          console.log(
            `Successfully updated hasProfile flag to false for user ${jobseekerProfile.user_id}`
          );
        }
      } else {
        console.error(
          "Error fetching user data for updating metadata:",
          userDataError
        );
      }
    } catch (metadataError) {
      // Log error but don't fail the profile deletion
      console.error(
        "Error updating user metadata to remove hasProfile flag:",
        metadataError
      );
    }

    res.json({
      message: "Profile deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Unexpected error deleting jobseeker profile:", error);
    res.status(500).json({
      error: "An unexpected error occurred while deleting the profile",
    });
  }
};
