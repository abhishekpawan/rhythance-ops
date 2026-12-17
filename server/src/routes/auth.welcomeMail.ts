import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import { getPortalSettingSync } from "../services/portalSettings.js";
import { supabase } from "./auth.supabase.js";
import { queueEmploymentAgreement } from "./auth.employmentAgreement.js";

const router = express.Router();

/**
 * POST /api/auth/send-confirmation-welcome
 *
 * Called by the client immediately after a jobseeker confirms their email.
 * Sends two emails:
 *   1. Welcome email — same template used when a recruiter creates the profile
 *   2. Employment Agreement — prompts the jobseeker to sign the agreement
 *
 * Idempotent: the `welcome_email_sent` flag in user_metadata prevents
 * duplicate sends. Jobseekers whose profiles were created by a recruiter
 * already have this flag set, so this endpoint is a no-op for them.
 */
router.post(
  "/send-confirmation-welcome",
  authenticateToken,
  async (req, res) => {
    try {
      const user = req.user!;
      const userId = user.id;
      const meta = user.user_metadata || {};

      // Only for jobseekers
      if (meta.user_type !== "jobseeker") {
        return res
          .status(200)
          .json({ skipped: true, reason: "not_a_jobseeker" });
      }

      // Already sent (recruiter-created flow or previous call)
      if (meta.welcome_email_sent === true) {
        return res.status(200).json({ skipped: true, reason: "already_sent" });
      }

      const email = user.email;
      if (!email) {
        return res.status(400).json({ error: "User has no email address" });
      }

      // Set flag immediately to prevent race-condition duplicate sends
      await supabase.auth.admin.updateUserById(userId, {
        user_metadata: { ...meta, welcome_email_sent: true },
      });

      const clientUrl = (process.env.CLIENT_URL || "").replace(/\/$/, "");
      const firstName = (meta.name || "").split(" ")[0] || "there";
      const portalUrl = clientUrl;
      const userName = (meta.name as string) || "there";

      const sgMail = (await import("@sendgrid/mail")).default;
      sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

      const { getNoReplyFromEmail } =
        await import("../middleware/emailNotifier.js");
      const fromEmail = getNoReplyFromEmail();

      const { jobseekerWelcomeHtmlTemplate } =
        await import("../email-templates/jobseeker-welcome-html.js");
      const { jobseekerWelcomeTextTemplate } =
        await import("../email-templates/jobseeker-welcome-txt.js");

      const welcomeHtml = jobseekerWelcomeHtmlTemplate({
        first_name: firstName,
        portal_url: portalUrl,
      });
      const welcomeText = jobseekerWelcomeTextTemplate({
        first_name: firstName,
        portal_url: portalUrl,
      });

      // Build the list of email promises — always send welcome email
      const emailPromises: Promise<any>[] = [
        sgMail.send({
          to: email,
          from: fromEmail,
          subject: `Welcome to ${getPortalSettingSync("portal.name")}`,
          html: welcomeHtml,
          text: welcomeText,
        }),
      ];

      await queueEmploymentAgreement({
        userId,
        email,
        userName,
        clientUrl,
        sgMail,
        fromEmail,
        emailPromises,
      });

      // Send all queued emails
      const results = await Promise.allSettled(emailPromises);

      const errors = results
        .filter((r) => r.status === "rejected")
        .map((r) => (r as PromiseRejectedResult).reason?.message);

      if (errors.length > 0) {
        console.error(
          "[send-confirmation-welcome] Some emails failed:",
          errors
        );
      } else {
        console.log(
          `[send-confirmation-welcome] Welcome + employment agreement emails sent to user ${userId}`
        );
      }

      return res
        .status(200)
        .json({ sent: true, errors: errors.length > 0 ? errors : undefined });
    } catch (error) {
      console.error("[send-confirmation-welcome] Error:", error);
      return res
        .status(500)
        .json({ error: "Failed to send confirmation welcome emails" });
    }
  }
);

export default router;
