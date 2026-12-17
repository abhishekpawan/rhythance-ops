import express from "express";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { getPortalSettingSync } from "../services/portalSettings.js";
import { roleAppMetadata } from "../utils/trustedRoles.js";
import { supabase } from "./user.supabase.js";
import { inviteActivity } from "./user.activity.js";

const router = express.Router();

/**
 * @route POST /api/users/invite-recruiter
 * @desc Invite a recruiter by email using Supabase Admin API. Sends an invitation email with redirect to complete-signup.
 * @access Private (Admin only)
 */
router.post(
  "/invite-recruiter",
  authenticateToken,
  authorizeRoles(["admin"]),
  inviteActivity,
  async (req, res) => {
    try {
      const { email, name } = req.body as { email?: string; name?: string };

      if (!email || !name) {
        return res.status(400).json({ error: "Email and name are required" });
      }

      // Check if user already exists with this email
      const { data: existingUser, error: checkError } =
        await supabase.auth.admin.listUsers();

      if (checkError) {
        console.error("Error checking existing users:", checkError);
        return res
          .status(500)
          .json({ error: "Failed to check user existence" });
      }

      // Check if email already exists
      const userExists = existingUser.users.some(
        (user) => user.email === email
      );
      if (userExists) {
        return res.status(409).json({
          error: "A user with this email already exists",
          details:
            "Please use a different email address or ask the user to reset their password if they forgot it.",
        });
      }

      const clientURL = process.env.CLIENT_URL || "http://localhost:5173";
      const redirectURL = clientURL.endsWith("/")
        ? `${clientURL}complete-signup`
        : `${clientURL}/complete-signup`;

      // Default recruiter metadata
      const userMetadata: Record<string, unknown> = {
        name,
        portal_name: getPortalSettingSync("portal.name"),
        user_type: "recruiter",
        user_role: ["recruiter"],
        onboarding_complete: false,
        phone_verified: false,
        hierarchy: {
          org_id: null,
          team_id: null,
          manager_id: null,
          level: 0,
        },
      };

      const { data, error } = await supabase.auth.admin.inviteUserByEmail(
        email,
        {
          data: userMetadata,
          redirectTo: redirectURL,
        } as any
      );

      if (error) {
        console.error("Supabase invite error:", error);
        return res.status(400).json({
          error: "Failed to send invitation",
          details: error.message || "Unknown error occurred",
        });
      }

      if (data?.user?.id) {
        await supabase.auth.admin.updateUserById(data.user.id, {
          app_metadata: roleAppMetadata("recruiter", ["recruiter"]),
        });
      }

      // Store user data for activity logging
      res.locals.invitedUser = data?.user;

      return res.status(200).json({
        success: true,
        message: "Invitation sent successfully",
        user: data?.user ?? null,
      });
    } catch (err) {
      console.error("Invite recruiter error:", err);
      return res.status(500).json({ error: "Failed to invite recruiter" });
    }
  }
);

export default router;
