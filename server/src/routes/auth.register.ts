import express from "express";
import { getPortalSettingSync } from "../services/portalSettings.js";
import { createSignInClient } from "../utils/signInClient.js";
import { roleAppMetadata } from "../utils/trustedRoles.js";
import { parseE164 } from "../utils/phoneNumber.js";
import { isRecruiterEmail } from "../utils/recruiterEmail.js";
import { supabase } from "./auth.supabase.js";
import { registerActivity } from "./auth.register.activity.js";

const router = express.Router();

// Register a new user
router.post("/register", registerActivity, async (req, res) => {
  try {
    const { email, password, name, phoneNumber } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // A number is stored in one form (+ and digits); text that is not a number is refused
    const parsedPhone = phoneNumber ? parseE164(phoneNumber) : undefined;
    if (phoneNumber && !parsedPhone) {
      return res
        .status(400)
        .json({ error: "Invalid phone number", code: "INVALID_PHONE" });
    }
    const normalizedPhone = parsedPhone ?? undefined;

    // A company address (portal setting access.staffEmailContains) signs up as a recruiter, any other as a jobseeker
    const userType = isRecruiterEmail(email) ? "recruiter" : "jobseeker";

    // Create user metadata with phoneNumber if provided
    const userMetadata: Record<string, any> = {
      name,
      portal_name: getPortalSettingSync("portal.name"),
      user_type: userType,
      // Ensure user_role exists for new users
      user_role: userType === "recruiter" ? ["recruiter"] : [],
      // Ensure hierarchy container exists for new users
      hierarchy: {
        org_id: null,
        team_id: null,
        manager_id: null,
        level: 0,
      },
      phone_verified: true,
    };

    // If phone number is provided, store it in metadata for now
    if (normalizedPhone) {
      userMetadata.phoneNumber = normalizedPhone;
    }

    const clientURL = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/$/, "");

    // Register the user with email and password
    const { data, error } = await createSignInClient().auth.signUp({
      email,
      password,
      phone: normalizedPhone,
      options: {
        data: userMetadata,
        emailRedirectTo: `${clientURL}/email-confirmed`,
      },
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    // Check if user is null, which indicates the email already exists
    if (!data.user) {
      return res
        .status(400)
        .json({ error: "An account with this email already exists" });
    }

    // Re-assert metadata (and phone) after signUp to avoid provider defaults overwriting our values
    if (data.user) {
      const { user } = data;
      const currentMeta = (user as any).user_metadata || {};
      const updatedMeta = {
        ...currentMeta,
        phone_verified: true,
        ...(normalizedPhone ? { phoneNumber: normalizedPhone } : {}),
      };
      try {
        await supabase.auth.admin.updateUserById(user.id, {
          user_metadata: updatedMeta,
          app_metadata: {
            ...roleAppMetadata(userType, userMetadata.user_role),
            // The staff phone code is sent to this number only (users cannot edit app_metadata)
            ...(userType === "recruiter" && normalizedPhone
              ? { twofa_phone: normalizedPhone }
              : {}),
          },
          ...(normalizedPhone ? { phone: normalizedPhone as any } : {}),
        });
      } catch (metaUpdateErr) {
        console.error("Post-signup metadata update error:", metaUpdateErr);
      }
    }

    // Store user data for activity logging
    res.locals.newUser = data.user;

    return res.status(201).json({
      message:
        "Registration successful. Please check your email for verification.",
      user: data.user,
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({ error: "Failed to register user" });
  }
});

export default router;
