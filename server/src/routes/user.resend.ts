import express from "express";
import sgMail from "@sendgrid/mail";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { onboardingReminderHtmlTemplate } from "../email-templates/onboarding-reminder-html.js";
import { onboardingReminderTextTemplate } from "../email-templates/onboarding-reminder-txt.js";
import { getNoReplyFromEmail } from "../middleware/emailNotifier.js";
import { getPortalSettingSync } from "../services/portalSettings.js";
import { supabase } from "./user.supabase.js";
import { resendActivity } from "./user.activity.js";

const router = express.Router();

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

/**
 * @route POST /api/users/resend-invitation
 * @desc Resend invitation to a user who hasn't completed onboarding
 * @access Private (Admin only)
 */
router.post(
  "/resend-invitation",
  authenticateToken,
  authorizeRoles(["admin"]),
  resendActivity,
  async (req, res) => {
    try {
      const { userId } = req.body as { userId?: string };

      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      // Get user details from Supabase
      const { data: userData, error: getUserError } =
        await supabase.auth.admin.getUserById(userId);

      if (getUserError || !userData.user) {
        console.error("Error fetching user:", getUserError);
        return res.status(404).json({ error: "User not found" });
      }

      const user = userData.user;
      const userMetadata = user.user_metadata || {};

      // Store user data for activity logging
      res.locals.targetUser = user;

      // Check if user has completed onboarding
      if (userMetadata.onboarding_complete === true) {
        return res.status(400).json({
          error:
            "User has already completed onboarding. Cannot resend invitation.",
        });
      }

      // Check if user has required metadata for resending
      if (!userMetadata.name || !user.email) {
        return res.status(400).json({
          error: "User is missing required information for invitation",
        });
      }

      const clientURL = process.env.CLIENT_URL || "http://localhost:5173";
      const onboardingURL = clientURL.endsWith("/")
        ? `${clientURL}complete-signup`
        : `${clientURL}/complete-signup`;

      // For users with verified emails but incomplete onboarding,
      // send a custom onboarding reminder email instead of using inviteUserByEmail
      if (user.email_confirmed_at) {
        // User has verified email, send custom onboarding reminder
        const emailVars = {
          name: userMetadata.name || "",
          onboarding_url: onboardingURL,
        };

        const htmlContent = onboardingReminderHtmlTemplate(emailVars);
        const textContent = onboardingReminderTextTemplate(emailVars);

        try {
          await sgMail.send({
            to: user.email,
            from: getNoReplyFromEmail(),
            subject: "Complete Your Account Setup - Action Required",
            text: textContent,
            html: htmlContent,
          });

          return res.status(200).json({
            success: true,
            message: `Onboarding reminder sent successfully to ${user.email}`,
            user: user,
          });
        } catch (emailError) {
          console.error("Error sending onboarding reminder email:", emailError);
          return res.status(500).json({
            error: "Failed to send onboarding reminder",
            details: "Email service error",
          });
        }
      } else {
        // User hasn't verified email yet, use Supabase invitation
        const { data, error } = await supabase.auth.admin.inviteUserByEmail(
          user.email,
          {
            data: {
              ...userMetadata,
              portal_name: getPortalSettingSync("portal.name"),
            },
            redirectTo: onboardingURL,
          } as any
        );

        if (error) {
          console.error("Error resending invitation:", error);
          return res.status(400).json({
            error: "Failed to resend invitation",
            details: error.message || "Unknown error occurred",
          });
        }

        return res.status(200).json({
          success: true,
          message: `Invitation resent successfully to ${user.email}`,
          user: data?.user ?? null,
        });
      }
    } catch (err) {
      console.error("Resend invitation error:", err);
      return res.status(500).json({ error: "Failed to resend invitation" });
    }
  }
);

export default router;
