import { Request, Response } from "express";
import { sendDocumentsToAiCheck } from "../services/aiVerification.js";
import {
  addressCaller,
  generateSecurePassword,
  isJobseekerAuthUser,
  normalizeEmail,
  ownSubmitBody,
} from "../routes/profileSubmitAccess.js";
import { roleAppMetadata } from "../utils/trustedRoles.js";
import { isFeatureEnabled } from "../services/featureFlags.js";
import { supabase } from "../services/profile.client.js";
import { getRequiredDocumentValidationError } from "../services/jobseeker.validation.js";
import { buildProfileRow } from "../services/profile.row.js";
import { createOnboardingConsent } from "../services/profile.onboardingConsent.js";
import { setHasProfile } from "../services/profile.userMetadata.js";

// POST /api/profile/submit: the jobseeker profile with its sign-in account, the welcome e-mail and the employment
// agreement (moved out of routes/profile.ts, R-9s; the e-mail, the row and the agreement are in services/profile.*.ts).
export const submitProfile = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;

    // Staff who create profiles may use any address; a jobseeker only their own (inbox 158, 160)
    const caller = addressCaller(req.user, req.body?.email);
    if (!caller) {
      return res.status(403).json({ error: "Access denied" });
    }
    // A jobseeker's own create ignores the staff-only fields (inbox 159)
    const profileData = caller === "owner" ? ownSubmitBody(req.body) : req.body;

    // Per-portal profile rules (feature flag)
    const lightRules = await isFeatureEnabled(
      "jobseeker_profile_godspeed_rules"
    );

    // Ensure required fields are present
    const requiredFields = [
      "firstName",
      "lastName",
      "dob",
      "email",
      "mobile",
      ...(lightRules ? ["licenseNumber"] : []),
    ];
    for (const field of requiredFields) {
      if (!profileData[field]) {
        return res
          .status(400)
          .json({ error: `Missing required field: ${field}` });
      }
    }

    // Auth stores emails lowercase; RPC used to match exactly and missed mixed-case input,
    // causing duplicate sign-up attempts and FK failures on jobseeker_profiles.
    const emailNormalized = normalizeEmail(profileData.email);

    // Validate business logic - at least one ID must be present
    // (under the light rules the licence number is already required above)
    if (
      !lightRules &&
      !profileData.licenseNumber &&
      !profileData.passportNumber
    ) {
      return res.status(400).json({
        error: "Either license number or passport number is required",
      });
    }

    const documentValidationError = getRequiredDocumentValidationError(
      profileData.documents,
      profileData.sinNumber,
      lightRules
    );
    if (documentValidationError) {
      return res.status(400).json({ error: documentValidationError });
    }

    // Check if the email already exists in jobseeker_profiles table
    const { data: existingProfileByEmail, error: emailCheckError } =
      await supabase
        .from("jobseeker_profiles")
        .select("id, email")
        .eq("email", emailNormalized)
        .maybeSingle();

    if (emailCheckError) {
      console.error("Error checking for existing email:", emailCheckError);
      return res
        .status(500)
        .json({ error: "Failed to validate email uniqueness" });
    }

    // If we're creating a new profile and the email already exists, return an error
    if (existingProfileByEmail) {
      return res.status(409).json({
        error: "A profile with this email already exists",
        field: "email",
      });
    }

    // Response data - will contain user creation info if needed
    const responseData: {
      success: boolean;
      message: string;
      accountCreated?: boolean;
      email?: string;
      password?: string;
    } = {
      success: true,
      message: "Profile created successfully",
    };

    // Check if a user account exists with the submitted email
    let profileUserId = ""; // Default to empty string
    let existingUserMetadata = {};

    try {
      // Execute a custom SQL query to find a user with the given email
      const { data: userByEmail, error: userLookupError } = await supabase.rpc(
        "get_user_id_by_email",
        {
          user_email: emailNormalized,
        }
      );

      if (userLookupError) {
        console.error("Error looking up user by email:", userLookupError);
        return res.status(500).json({
          error: "Failed to verify user account. Please try again.",
        });
      } else if (userByEmail && userByEmail !== null) {
        // If a user with the provided email exists, use their ID
        profileUserId = userByEmail;
        console.log(`Found existing user account, using ID: ${profileUserId}`);

        // Get existing user metadata to merge with updates
        const { data: userData, error: userDataError } =
          await supabase.auth.admin.getUserById(profileUserId);
        // An address that belongs to a staff account is refused: nothing is stored (inbox 160)
        if (userDataError || !userData?.user) {
          return res.status(500).json({
            error: "Failed to verify user account. Please try again.",
          });
        }
        if (!isJobseekerAuthUser(userData.user)) {
          return res.status(409).json({
            error: "An account with this email already exists",
            field: "email",
          });
        }
        if (caller === "owner" && profileUserId !== userId) {
          return res.status(403).json({ error: "Access denied" });
        }
        existingUserMetadata = userData.user.user_metadata || {};
      } else if (caller === "owner") {
        return res.status(403).json({ error: "Access denied" });
      } else {
        console.log(
          "No existing user account found for the profile email, creating new account"
        );

        const randomPassword = generateSecurePassword();

        // Server-side user creation (avoids signUp client/session quirks)
        const { data: newUserData, error: signupError } =
          await supabase.auth.admin.createUser({
            email: emailNormalized,
            password: randomPassword,
            email_confirm: true,
            app_metadata: roleAppMetadata("jobseeker", []),
            user_metadata: {
              name: `${profileData.firstName} ${profileData.lastName}`,
              user_type: "jobseeker",
              hasProfile: true,
              phoneNumber: profileData.mobile,
              welcome_email_sent: true,
            },
          });

        if (signupError) {
          console.error("Error creating user account:", signupError);
          return res.status(400).json({
            error:
              signupError.message ||
              "Failed to create user account. Please try again or use a different email.",
          });
        } else if (newUserData?.user) {
          profileUserId = newUserData.user.id;
          existingUserMetadata = newUserData.user.user_metadata || {};
          console.log(`Created new user account with ID: ${profileUserId}`);

          // Add account information to the response
          responseData.accountCreated = true;
          responseData.email = emailNormalized;
          responseData.password = randomPassword;

          // Store account creation flag for activity logging
          res.locals.accountCreated = true;
        } else {
          console.error("User creation returned no user");
          return res.status(400).json({
            error:
              "Failed to create user account. This email may already exist. Please try again.",
          });
        }
      }
    } catch (userLookupError) {
      console.error("Error looking up user by email:", userLookupError);
      return res.status(500).json({
        error: "Failed to verify user account. Please try again.",
      });
    }

    if (!profileUserId) {
      return res.status(400).json({
        error:
          "Could not determine user account for this profile. Please try again.",
      });
    }

    const finalProfileData = buildProfileRow(
      profileData,
      profileUserId,
      emailNormalized,
      userId
    );

    // Create a new profile in database
    const { data, error } = await supabase
      .from("jobseeker_profiles")
      .insert([finalProfileData])
      .select();

    if (error) {
      console.error("Error creating profile:", error);
      return res.status(500).json({ error: "Failed to create profile" });
    }

    // Store the created profile for activity logging
    res.locals.newProfile = data && data.length > 0 ? data[0] : null;

    // Update user metadata to set hasProfile=true while preserving existing metadata
    await setHasProfile(profileUserId, existingUserMetadata);

    console.log(
      `Profile created with user_id: ${profileUserId}, creator_id: ${userId}`
    );

    // Create onboarding employment agreement consent record for the jobseeker
    await createOnboardingConsent(
      profileUserId,
      userId,
      profileData,
      emailNormalized
    );

    // If there was a draft, we can delete it now
    await supabase
      .from("jobseeker_profile_drafts")
      .delete()
      .eq("user_id", userId);

    // Send the documents to the AI document check in the background (see services/aiVerification.ts)
    void sendDocumentsToAiCheck(
      {
        id: data && data.length > 0 ? data[0].id : null,
        user_id: finalProfileData.user_id,
        documents: finalProfileData.documents,
      },
      req.headers.authorization
    );

    // Return response immediately without waiting for AI verification
    return res.status(200).json({
      ...responseData,
      profile: data && data.length > 0 ? data[0] : null,
    });
  } catch (error) {
    console.error("Profile creation error:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
