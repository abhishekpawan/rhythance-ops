import type sgMailType from "@sendgrid/mail";
import { supabase } from "./auth.supabase.js";

// The consent record and the e-mail of the employment agreement, part of send-confirmation-welcome (moved out of
// auth.welcomeMail.ts unchanged: the same statements, now a function that adds its e-mail to the list).
interface EmploymentAgreementContext {
  userId: string;
  email: string;
  userName: string;
  clientUrl: string;
  sgMail: typeof sgMailType;
  fromEmail: string;
  emailPromises: Promise<any>[];
}

export async function queueEmploymentAgreement({
  userId,
  email,
  userName,
  clientUrl,
  sgMail,
  fromEmail,
  emailPromises,
}: EmploymentAgreementContext) {
  // Create employment agreement consent record and queue the email
  try {
    const { data: employmentTemplate } = await supabase
      .from("consent_document_templates")
      .select("*")
      .eq("template_name", "employmentAgreement")
      .eq("is_active", true)
      .single();

    if (employmentTemplate) {
      // Find or create the shared onboarding consent document
      let { data: onboardingDoc } = await supabase
        .from("consent_documents")
        .select("*")
        .eq("is_jobseeker_onboarding", true)
        .eq("template_id", employmentTemplate.id)
        .eq("is_active", true)
        .single();

      if (!onboardingDoc) {
        const { data: newDoc } = await supabase
          .from("consent_documents")
          .insert({
            file_name: employmentTemplate.file_name,
            file_path: employmentTemplate.file_path,
            consent_mode: "autofill",
            autofill_fields: employmentTemplate.field_mappings,
            template_id: employmentTemplate.id,
            uploaded_by: userId,
            is_jobseeker_onboarding: true,
            is_active: true,
            version: 1,
          })
          .select()
          .single();
        onboardingDoc = newDoc;
      }

      if (onboardingDoc) {
        // Check if a consent record already exists (e.g. recruiter-created)
        const { data: existingRecord } = await supabase
          .from("consent_records")
          .select("*")
          .eq("consentable_id", userId)
          .eq("consentable_type", "user")
          .eq("document_id", onboardingDoc.id)
          .eq("is_jobseeker_onboarding", true)
          .single();

        let consentToken: string;

        if (existingRecord) {
          consentToken = existingRecord.consent_token;
        } else {
          const crypto = await import("crypto");
          consentToken = crypto.randomBytes(32).toString("hex");

          await supabase.from("consent_records").insert({
            document_id: onboardingDoc.id,
            consentable_id: userId,
            consentable_type: "user",
            status: "pending",
            consent_token: consentToken,
            is_jobseeker_onboarding: true,
            sent_at: new Date().toISOString(),
          });

          console.log(
            `[send-confirmation-welcome] Created onboarding consent record for user ${userId}`
          );
        }

        // Queue employment agreement email
        const {
          employmentAgreementHtmlTemplate,
          employmentAgreementTextTemplate,
        } = await import("../email-templates/employment-agreement-html.js");

        const consentUrl = `${clientUrl}/consent?token=${consentToken}`;
        const loginUrl = `${clientUrl}/login`;

        emailPromises.push(
          sgMail.send({
            to: email,
            from: fromEmail,
            subject: "Action Required: Sign Your Employment Agreement",
            html: employmentAgreementHtmlTemplate({
              recipientName: userName,
              consentUrl,
              loginUrl,
            }),
            text: employmentAgreementTextTemplate({
              recipientName: userName,
              consentUrl,
              loginUrl,
            }),
          })
        );
      }
    } else {
      console.log(
        "[send-confirmation-welcome] Employment agreement template not found, skipping"
      );
    }
  } catch (consentError) {
    // Don't block welcome email if consent setup fails
    console.error(
      "[send-confirmation-welcome] Error setting up employment agreement:",
      consentError
    );
  }
}
