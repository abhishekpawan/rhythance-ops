import { Request, Response } from "express";
import { supabaseAdmin } from "../services/jobseeker.client.js";
import type {
  DbJobseekerProfile,
  DocumentRecord,
} from "../services/jobseeker.types.js";
import { canAccessProfile } from "../services/jobseeker.helpers.js";
import { mergeAiValidations } from "../services/jobseeker.documents.js";

/**
 * @route GET /api/jobseekers/:id
 * @desc Get a specific jobseeker profile (detailed view)
 * @access Public (Owner, Admin, Recruiter)
 */
export const getJobseekerProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Use the admin client to bypass RLS
    // First try to find by profile ID, then by user_id if not found
    let profile: DbJobseekerProfile | null = null;
    let error: any = null;

    // Try finding by profile ID first
    const { data: profileById, error: profileByIdError } = await supabaseAdmin
      .from("jobseeker_profiles")
      .select<string, DbJobseekerProfile>("*")
      .eq("id", id)
      .maybeSingle();

    if (profileByIdError) {
      console.error("Error fetching profile by ID:", profileByIdError);
      return res
        .status(500)
        .json({ error: "Failed to fetch detailed jobseeker profile" });
    }

    if (profileById) {
      profile = profileById;
    } else {
      // If not found by profile ID, try finding by user_id
      const { data: profileByUserId, error: profileByUserIdError } =
        await supabaseAdmin
          .from("jobseeker_profiles")
          .select<string, DbJobseekerProfile>("*")
          .eq("user_id", id)
          .maybeSingle();

      if (profileByUserIdError) {
        console.error(
          "Error fetching profile by user_id:",
          profileByUserIdError
        );
        return res
          .status(500)
          .json({ error: "Failed to fetch detailed jobseeker profile" });
      }

      profile = profileByUserId;
    }

    if (!profile) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // A jobseeker may only read their own profile (it holds SIN and documents).
    if (!canAccessProfile(req.user, profile.user_id)) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Convert snake_case keys to camelCase for the entire profile object
    const formattedProfile: { [key: string]: any } = {};
    Object.entries(profile).forEach(([key, value]) => {
      const camelKey = key.replace(/_([a-z])/g, (m, p1) => p1.toUpperCase());
      formattedProfile[camelKey] = value;
    });

    // If profile has documents, fetch AI validation data for each document
    if (profile.documents && profile.documents.length > 0) {
      // First, initialize all documents with null aiValidation
      formattedProfile.documents = profile.documents.map(
        (doc: DocumentRecord) => ({
          ...doc,
          aiValidation: null,
        })
      );

      // Extract document IDs
      const documentIds = profile.documents
        .filter((doc) => doc.id) // Filter out documents without an ID
        .map((doc) => doc.id);

      if (documentIds.length > 0) {
        // Fetch AI validation data for these documents
        const { data: aiValidations, error: aiError } = await supabaseAdmin
          .from("ai_validation")
          .select("document_id, ai_response, document_status")
          .in("document_id", documentIds);

        if (aiError) {
          console.error("Error fetching AI validation data:", aiError);
          // Don't fail the whole request if we can't get validation data
        } else if (aiValidations && aiValidations.length > 0) {
          formattedProfile.documents = mergeAiValidations(
            formattedProfile.documents,
            aiValidations
          );
        }
      }
    }

    // Fetch creator details if created_by_user_id exists
    if (profile.created_by_user_id) {
      try {
        const { data: creatorData, error: creatorError } =
          await supabaseAdmin.auth.admin.getUserById(
            profile.created_by_user_id
          );

        if (!creatorError && creatorData.user) {
          // Add creator details to the formatted profile
          formattedProfile.creatorDetails = {
            id: creatorData.user.id,
            email: creatorData.user.email,
            name: creatorData.user.user_metadata?.name || "Unknown",
            userType: creatorData.user.user_metadata?.user_type || "Unknown",
            createdAt: creatorData.user.created_at,
          };
        }
      } catch (creatorError) {
        console.error("Error fetching creator details:", creatorError);
        // Don't fail the whole request if creator details can't be fetched
      }
    }

    // Fetch updater details if updated_by_user_id exists
    if (profile.updated_by_user_id) {
      try {
        const { data: updaterData, error: updaterError } =
          await supabaseAdmin.auth.admin.getUserById(
            profile.updated_by_user_id
          );

        if (!updaterError && updaterData.user) {
          // Add updater details to the formatted profile
          formattedProfile.updaterDetails = {
            id: updaterData.user.id,
            email: updaterData.user.email,
            name: updaterData.user.user_metadata?.name || "Unknown",
            userType: updaterData.user.user_metadata?.user_type || "Unknown",
            updatedAt: profile.updated_at,
          };
        }
      } catch (updaterError) {
        console.error("Error fetching updater details:", updaterError);
        // Don't fail the whole request if updater details can't be fetched
      }
    }

    // Compute inactivity status (60 days threshold for jobseekers)
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const lastActivity = formattedProfile.lastActivityAt
      ? new Date(formattedProfile.lastActivityAt)
      : new Date(formattedProfile.createdAt || profile.created_at);
    formattedProfile.isInactive = lastActivity < sixtyDaysAgo;

    res.json(formattedProfile);
  } catch (error) {
    console.error(
      "Unexpected error fetching detailed jobseeker profile:",
      error
    );
    res.status(500).json({
      error:
        "An unexpected error occurred while fetching detailed jobseeker profile",
    });
  }
};
