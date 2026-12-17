import type { Request, Response } from "express";
import type { ActivityData } from "../middleware/activityLogger.js";

// What the jobseeker write routes record in the activity log (moved out of routes/jobseekers.ts unchanged, R-9s); the
// router passes each one to activityLogger({ onSuccess }).

export const activateJobseekerActivity = (
  req: Request,
  res: Response
): ActivityData => {
  const currentProfile = res.locals.currentProfile || {};
  const profileName =
    currentProfile.first_name && currentProfile.last_name
      ? `${currentProfile.first_name} ${currentProfile.last_name}`.trim()
      : currentProfile.email || "Unknown";

  return {
    actionType: "verify_jobseeker", // Reusing an existing action type for tracking
    actionVerb: "marked as active",
    primaryEntityType: "jobseeker",
    primaryEntityId: req.params.id,
    primaryEntityName: profileName,
    displayMessage: `Marked jobseeker profile for ${profileName} as active`,
    category: "candidate_management" as const,
    priority: "normal" as const,
    status: "completed",
    metadata: {
      profileId: req.params.id,
      email: currentProfile.email,
    },
  };
};

export const statusJobseekerActivity = (
  req: Request,
  res: Response
): ActivityData => {
  const currentProfile = res.locals.currentProfile || {};
  const updatedProfile = res.locals.updatedProfile || {};
  const { status, rejectionReason } = req.body;

  // Determine the specific action type based on the status
  let actionType:
    "verify_jobseeker" | "reject_jobseeker" | "pending_jobseeker" =
    "pending_jobseeker";
  let actionVerb = "updated";

  if (status === "verified") {
    actionType = "verify_jobseeker";
    actionVerb = "verified";
  } else if (status === "rejected") {
    actionType = "reject_jobseeker";
    actionVerb = "rejected";
  } else if (status === "pending") {
    actionType = "pending_jobseeker";
    actionVerb = "set to pending";
  }

  const profileName =
    currentProfile.first_name && currentProfile.last_name
      ? `${currentProfile.first_name} ${currentProfile.last_name}`.trim()
      : currentProfile.email || "Unknown";

  return {
    actionType,
    actionVerb,
    primaryEntityType: "jobseeker",
    primaryEntityId: req.params.id,
    primaryEntityName: profileName,
    displayMessage: `${
      actionVerb.charAt(0).toUpperCase() + actionVerb.slice(1)
    } jobseeker profile for ${profileName}${
      status === "rejected" && rejectionReason
        ? ` with reason: ${rejectionReason}`
        : ""
    }${
      status === "verified" && updatedProfile.employee_id
        ? ` and assigned employee code ${updatedProfile.employee_id}`
        : ""
    }`,
    category: "candidate_management" as const,
    priority: status === "rejected" ? ("high" as const) : ("normal" as const),
    status: "completed",
    metadata: {
      profileId: req.params.id,
      oldStatus: currentProfile.verification_status,
      newStatus: status,
      rejectionReason: status === "rejected" ? rejectionReason : null,
      employeeCodeAssigned:
        status === "verified" && updatedProfile.employee_id
          ? updatedProfile.employee_id
          : null,
      email: currentProfile.email,
    },
  };
};

export const updateJobseekerActivity = (
  req: Request,
  res: Response
): ActivityData => {
  // Get the updated profile data from the response
  const updatedProfile = res.locals.updatedProfile || {};
  const profileData = req.body;

  return {
    actionType: "update_jobseeker",
    actionVerb: "updated",
    primaryEntityType: "jobseeker",
    primaryEntityId: req.params.id,
    primaryEntityName:
      updatedProfile.first_name && updatedProfile.last_name
        ? `${updatedProfile.first_name} ${updatedProfile.last_name}`.trim()
        : profileData.firstName && profileData.lastName
          ? `${profileData.firstName} ${profileData.lastName}`.trim()
          : updatedProfile.email || profileData.email || "Unknown",
    displayMessage: `Updated jobseeker profile for ${
      updatedProfile.first_name && updatedProfile.last_name
        ? `${updatedProfile.first_name} ${updatedProfile.last_name}`.trim()
        : profileData.firstName && profileData.lastName
          ? `${profileData.firstName} ${profileData.lastName}`.trim()
          : updatedProfile.email || profileData.email || "Unknown"
    }`,
    category: "candidate_management",
    priority: "normal",
    status: "completed",
    metadata: {
      profileId: req.params.id,
      updatedFields: Object.keys(profileData).filter(
        (key) => key !== "documents"
      ),
      hasDocuments: !!(
        profileData.documents && profileData.documents.length > 0
      ),
      email: updatedProfile.email || profileData.email,
    },
  };
};

export const deleteJobseekerActivity = (
  req: Request,
  res: Response
): ActivityData => {
  const jobseekerProfile = res.locals.jobseekerProfile;
  return {
    actionType: "delete_jobseeker",
    actionVerb: "deleted",
    primaryEntityType: "jobseeker",
    primaryEntityId: req.params.id,
    primaryEntityName: jobseekerProfile
      ? `${jobseekerProfile.first_name || ""} ${
          jobseekerProfile.last_name || ""
        }`.trim() ||
        jobseekerProfile.email ||
        `Jobseeker ${req.params.id}`
      : `Jobseeker ${req.params.id}`,
    displayMessage: `Deleted jobseeker profile ${
      jobseekerProfile
        ? `for ${jobseekerProfile.first_name || ""} ${
            jobseekerProfile.last_name || ""
          }`.trim() || jobseekerProfile.email
        : req.params.id
    }`,
    category: "candidate_management",
    priority: "normal",
    status: "completed",
    metadata: {
      profileId: req.params.id,
      deletedProfile: jobseekerProfile
        ? {
            firstName: jobseekerProfile.first_name,
            lastName: jobseekerProfile.last_name,
            email: jobseekerProfile.email,
            phoneNumber: jobseekerProfile.phone_number,
            status: jobseekerProfile.status,
          }
        : null,
    },
  };
};
