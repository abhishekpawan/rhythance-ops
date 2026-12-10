import { Request, Response } from "express";
import {
  emailNotifier,
  getAssignmentFromEmail,
} from "../middleware/emailNotifier.js";
import {
  getFeatureFlagSetting,
  isFeatureEnabled,
} from "../services/featureFlags.js";
import { supabase } from "../services/position.client.js";
import {
  buildAssignmentEmail,
  buildRemovalEmail,
} from "../services/position.assignment.mail.js";

// The two mails of the assign and unassign routes: they look up the candidate's address (and, for the assignment, the
// handbook) and hand the data to the builders in services/position.assignment.mail.ts. Moved out of routes/positions.ts
// unchanged (R-8s).

export const assignMail = emailNotifier({
  onSuccessEmail: async (req: Request, res: Response) => {
    const shouldSendEmail =
      req.body.sendEmail !== false && req.body.sendEmail !== "false";
    if (!shouldSendEmail) {
      console.log(
        "[EmailNotifier] sendEmail is false, skipping employee assignment email."
      );
      return null;
    }

    const candidateName = res.locals.candidateName;
    const candidateId = req.body.candidateId;
    let candidateEmail = res.locals.candidateEmail;
    // Fetch candidate email if not present
    if (!candidateEmail && candidateId) {
      const { data: candidateProfile } = await supabase
        .from("jobseeker_profiles")
        .select("email, first_name, last_name")
        .eq("user_id", candidateId)
        .maybeSingle();
      if (candidateProfile) {
        candidateEmail = candidateProfile.email;
      }
    }
    if (!candidateEmail) return null;

    // Employee handbook attachment: only for portals where the
    // attach_handbook_to_assignment_email feature flag is on.
    const attachHandbook = await isFeatureEnabled(
      "attach_handbook_to_assignment_email"
    );
    let handbookAttachment = null;
    if (attachHandbook) {
      // Download employee handbook from Supabase storage
      try {
        // Where the handbook lives and what it is called in the email are this
        // portal's settings for the flag (defaults are Godspeed's).
        const [storageBucket, documentPath, attachmentName] = await Promise.all(
          [
            getFeatureFlagSetting(
              "attach_handbook_to_assignment_email",
              "bucket"
            ),
            getFeatureFlagSetting(
              "attach_handbook_to_assignment_email",
              "path"
            ),
            getFeatureFlagSetting(
              "attach_handbook_to_assignment_email",
              "fileName"
            ),
          ]
        );

        let handbookData = null;
        let handbookError = null;

        console.log(
          `[EmailNotifier] Trying to download handbook from path: ${documentPath}`
        );
        const { data, error } = await supabase.storage
          .from(storageBucket)
          .download(documentPath);

        if (!error && data) {
          handbookData = data;
          console.log(
            `[EmailNotifier] Successfully downloaded handbook from: ${documentPath}`
          );
        } else {
          console.log(
            `[EmailNotifier] Failed to download from ${documentPath}:`,
            error
          );
          handbookError = error;
        }

        if (handbookData) {
          // Convert to base64 for email attachment
          const handbookBuffer = Buffer.from(await handbookData.arrayBuffer());
          handbookAttachment = {
            content: handbookBuffer.toString("base64"),
            filename: attachmentName,
            type: "application/pdf",
            disposition: "attachment",
          };
          console.log(
            "[EmailNotifier] Employee handbook prepared for attachment"
          );
        } else {
          console.error(
            "[EmailNotifier] Failed to download employee handbook from any path:",
            handbookError
          );
        }
      } catch (error) {
        console.error(
          "[EmailNotifier] Error downloading employee handbook:",
          error
        );
      }
    }

    return buildAssignmentEmail({
      candidateName,
      position: res.locals.position,
      candidateEmail,
      from: getAssignmentFromEmail(),
      handbookAttachment,
      attachHandbook,
    });
  },
});

export const removeMail = emailNotifier({
  onSuccessEmail: async (req: Request, res: Response) => {
    const rawSendEmail =
      req.query.sendEmail !== undefined
        ? req.query.sendEmail
        : req.body?.sendEmail;
    const shouldSendEmail =
      rawSendEmail !== false &&
      rawSendEmail !== "false" &&
      rawSendEmail !== 0 &&
      rawSendEmail !== "0";

    if (!shouldSendEmail) {
      console.log(
        "[EmailNotifier] sendEmail is false, skipping employee removal email."
      );
      return null;
    }

    const candidateName = res.locals.candidateName;
    const candidateId = req.params.candidateId;
    let candidateEmail = res.locals.candidateEmail;
    // Fetch candidate email if not present
    if (!candidateEmail && candidateId) {
      const { data: candidateProfile } = await supabase
        .from("jobseeker_profiles")
        .select("email, first_name, last_name")
        .eq("user_id", candidateId)
        .maybeSingle();
      if (candidateProfile) {
        candidateEmail = candidateProfile.email;
      }
    }
    if (!candidateEmail) return null;
    return buildRemovalEmail({
      candidateName,
      position: res.locals.position,
      candidateEmail,
      from: getAssignmentFromEmail(),
    });
  },
});
