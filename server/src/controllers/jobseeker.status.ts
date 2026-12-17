import { Request, Response } from "express";
import { hasAccessRole } from "../middleware/auth.js";
import { supabaseAdmin } from "../services/jobseeker.client.js";
import type {
  DbJobseekerProfile,
  DocumentRecord,
  JobSeekerDetailedProfile,
} from "../services/jobseeker.types.js";
import { extractLocation, formatName } from "../services/jobseeker.helpers.js";
import { nextEmployeeCode } from "../services/jobseeker.employeeCode.js";

/**
 * @route PUT /api/jobseekers/:id/status
 * @desc Update a jobseeker profile status
 * @access Public (Owner, Admin, Recruiter)
 */
export const updateJobseekerStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    // Validate the status
    if (!["pending", "verified", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid status value" });
    }

    // If status is 'rejected', rejectionReason is required
    if (
      status === "rejected" &&
      (!rejectionReason || rejectionReason.trim() === "")
    ) {
      return res.status(400).json({
        error: "Rejection reason is required when setting status to rejected",
      });
    }

    // Get current profile to check existing status and employee_id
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

    // Only admins and recruiters may verify or reject a profile. A jobseeker may
    // only put their OWN profile back to "pending" (done after they resubmit).
    const isStaff =
      hasAccessRole(req.user, "admin") || hasAccessRole(req.user, "recruiter");
    if (
      !isStaff &&
      !(status === "pending" && currentProfile.user_id === req.user?.id)
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Store current profile for activity logger
    res.locals.currentProfile = currentProfile;

    // Prepare update data
    const updateData: any = {
      verification_status: status,
      updated_at: new Date().toISOString(),
    };

    // Generate employee code if status is being set to 'verified' and no employee_id exists
    if (status === "verified" && !currentProfile.employee_id) {
      try {
        // Get the highest existing employee code to determine the next number
        const { data: existingCodes, error: codeError } = await supabaseAdmin
          .from("jobseeker_profiles")
          .select("employee_id")
          .not("employee_id", "is", null)
          .like("employee_id", "GS%")
          .order("employee_id", { ascending: false })
          .limit(1);

        if (codeError) {
          console.error("Error fetching existing employee codes:", codeError);
          // Continue without generating code if we can't fetch existing codes
        } else {
          const employeeCode = nextEmployeeCode(existingCodes);
          updateData.employee_id = employeeCode;

          console.log(
            `Generated employee code: ${employeeCode} for profile ${id}`
          );
        }
      } catch (codeGenerationError) {
        console.error("Error generating employee code:", codeGenerationError);
        // Continue with the status update even if code generation fails
      }
    }

    // Handle rejection_reason based on status
    if (status === "rejected") {
      // Set rejection_reason when rejecting
      updateData.rejection_reason = rejectionReason;
    } else if (status === "verified") {
      // Clear rejection_reason when verifying (profile is approved)
      updateData.rejection_reason = null;
    }
    // Note: When status is "pending", we DON'T touch rejection_reason
    // This preserves the rejection reason from a previous rejection
    // so recruiters can see why it was rejected before

    // Use the admin client to bypass RLS for the update
    const { data, error } = await supabaseAdmin
      .from("jobseeker_profiles")
      .update(updateData)
      .eq("id", id)
      .select<string, DbJobseekerProfile>() // Specify type for select
      .single();

    if (error) {
      console.error("Error updating profile status in database:", error);
      // Handle specific Supabase error for not found during update
      if (error.code === "PGRST116") {
        return res
          .status(404)
          .json({ error: "Profile not found to update status" });
      }
      return res.status(500).json({ error: "Failed to update profile status" });
    }

    if (!data) {
      // Should be redundant due to error handling
      return res
        .status(404)
        .json({ error: "Profile not found after update attempt" });
    }

    // Store updated profile for activity logger
    res.locals.updatedProfile = data;

    // Format the updated profile to match the detailed frontend expectation
    const updatedDbProfile = data;
    const formattedProfile: JobSeekerDetailedProfile = {
      id: updatedDbProfile.id,
      userId: updatedDbProfile.user_id,
      name: formatName(updatedDbProfile),
      email: updatedDbProfile.email,
      phoneNumber: updatedDbProfile.mobile || null,
      phone: updatedDbProfile.mobile,
      status: updatedDbProfile.verification_status || status, // Use the new status
      createdAt: updatedDbProfile.created_at,
      updatedAt: updatedDbProfile.updated_at,
      location: extractLocation(updatedDbProfile),
      bio:
        updatedDbProfile.license_type ||
        updatedDbProfile.work_preference ||
        undefined,
      // Add type to doc in find callback
      resume:
        updatedDbProfile.documents?.find(
          (doc: DocumentRecord) => doc.documentType === "resume"
        )?.documentPath || undefined,
      experience: updatedDbProfile.experience,
      // Include documents in the updated response as well
      documents: updatedDbProfile.documents || [],
      education: [],
      experienceList: [],
      // Include rejection reason in the response
      rejectionReason: updatedDbProfile.rejection_reason,
    };

    // Include employee code in success message if one was generated
    let message = "Profile status updated successfully";
    if (status === "verified" && updateData.employee_id) {
      message += ` and employee code ${updateData.employee_id} has been assigned`;
    }

    res.json({
      message,
      profile: formattedProfile, // Return the formatted updated profile
    });
  } catch (error) {
    console.error("Unexpected error updating jobseeker status:", error);
    res.status(500).json({
      error: "An unexpected error occurred while updating profile status",
    });
  }
};
