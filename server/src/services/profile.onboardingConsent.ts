import { supabase } from "./profile.client.js";

// The employment agreement a new jobseeker gets to sign: the shared onboarding consent document, the consent record and
// the e-mail with the signing link. Never throws (moved out of routes/profile.ts unchanged, R-9s).
export async function createOnboardingConsent(
  profileUserId: string,
  userId: string,
  profileData: any,
  emailNormalized: string
) {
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
        // Generate consent token
        const crypto = await import("crypto");
        const consentToken = crypto.randomBytes(32).toString("hex");

        await supabase.from("consent_records").insert({
          document_id: onboardingDoc.id,
          consentable_id: profileUserId,
          consentable_type: "user",
          status: "pending",
          consent_token: consentToken,
          is_jobseeker_onboarding: true,
          sent_at: new Date().toISOString(),
        });

        console.log(
          `Created onboarding consent record for user ${profileUserId}`
        );

        // Send employment agreement email to the jobseeker
        try {
          const {
            employmentAgreementHtmlTemplate,
            employmentAgreementTextTemplate,
          } = await import("../email-templates/employment-agreement-html.js");
          const { default: sgMail } = await import("@sendgrid/mail");
          const { getNoReplyFromEmail } =
            await import("../middleware/emailNotifier.js");

          const clientURL = process.env.CLIENT_URL || "http://localhost:5173";
          const recipientName = `${profileData.firstName} ${profileData.lastName}`;
          const consentUrl = `${clientURL}/consent?token=${consentToken}`;
          const loginUrl = `${clientURL}/login`;
          const fromEmail = getNoReplyFromEmail();

          await sgMail.send({
            to: emailNormalized,
            from: fromEmail,
            subject: "Action Required: Sign Your Employment Agreement",
            html: employmentAgreementHtmlTemplate({
              recipientName,
              consentUrl,
              loginUrl,
            }),
            text: employmentAgreementTextTemplate({
              recipientName,
              consentUrl,
              loginUrl,
            }),
          });
          console.log(
            `✉️ Employment agreement email sent for user ${profileUserId}`
          );
        } catch (emailErr) {
          console.error("Error sending employment agreement email:", emailErr);
        }
      }
    } else {
      console.log(
        "Employment agreement template not found, skipping onboarding consent creation"
      );
    }
  } catch (consentError) {
    // Don't fail profile creation if consent setup fails
    console.error("Error creating onboarding consent record:", consentError);
  }
}
