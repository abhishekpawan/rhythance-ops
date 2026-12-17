import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import { supabase } from "./auth.supabase.js";

const router = express.Router();

/**
 * POST /api/auth/first-login-reminder
 *
 * Called by the client on first login when the jobseeker has NOT yet
 * completed their profile. Sends the "Complete Your Account Setup" email.
 *
 * Idempotent: the `setup_reminder_sent` flag in user_metadata prevents
 * duplicate sends. Skipped entirely if the user already has a profile
 * (hasProfile === true).
 */
router.post("/first-login-reminder", authenticateToken, async (req, res) => {
  try {
    const user = req.user!;
    const userId = user.id;
    const meta = user.user_metadata || {};

    // Only for jobseekers
    if (meta.user_type !== "jobseeker") {
      return res.status(200).json({ skipped: true, reason: "not_a_jobseeker" });
    }

    // Skip if the user already has a completed profile
    if (meta.hasProfile === true) {
      return res.status(200).json({ skipped: true, reason: "has_profile" });
    }

    // Already sent
    if (meta.setup_reminder_sent === true) {
      return res.status(200).json({ skipped: true, reason: "already_sent" });
    }

    const email = user.email;
    if (!email) {
      return res.status(400).json({ error: "User has no email address" });
    }

    // Set flag immediately to prevent race-condition duplicate sends
    await supabase.auth.admin.updateUserById(userId, {
      user_metadata: { ...meta, setup_reminder_sent: true },
    });

    const clientUrl = (process.env.CLIENT_URL || "").replace(/\/$/, "");
    const firstName = (meta.name || "").split(" ")[0] || "there";
    const onboardingUrl = clientUrl + "/profile/create";

    const sgMail = (await import("@sendgrid/mail")).default;
    sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

    const { getNoReplyFromEmail } =
      await import("../middleware/emailNotifier.js");
    const fromEmail = getNoReplyFromEmail();

    const { onboardingReminderHtmlTemplate } =
      await import("../email-templates/onboarding-reminder-html.js");
    const { onboardingReminderTextTemplate } =
      await import("../email-templates/onboarding-reminder-txt.js");

    const onboardingHtml = onboardingReminderHtmlTemplate({
      name: firstName,
      onboarding_url: onboardingUrl,
    });
    const onboardingText = onboardingReminderTextTemplate({
      name: firstName,
      onboarding_url: onboardingUrl,
    });

    await sgMail.send({
      to: email,
      from: fromEmail,
      subject: "Complete Your Account Setup — Action Required",
      html: onboardingHtml,
      text: onboardingText,
    });

    console.log(
      `[first-login-reminder] Account setup reminder sent to user ${req.user?.id}`
    );
    return res.status(200).json({ sent: true });
  } catch (error) {
    console.error("[first-login-reminder] Error:", error);
    return res
      .status(500)
      .json({ error: "Failed to send account setup reminder" });
  }
});

export default router;
