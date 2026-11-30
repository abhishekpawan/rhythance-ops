import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import {
  employmentAgreementHtmlTemplate,
  employmentAgreementTextTemplate,
} from "../email-templates/employment-agreement-html.js";
import { generateConsentToken } from "../services/consent.helpers.js";

export const getOnboardingConsent = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userType = (
      req.user?.user_metadata as Record<string, unknown> | undefined
    )?.user_type;
    if (userType !== "jobseeker") {
      return res
        .status(403)
        .json({ error: "Only jobseekers can access this endpoint" });
    }

    // 1. Find the employmentAgreement template
    const { data: template, error: templateError } = await supabase
      .from("consent_document_templates")
      .select("*")
      .eq("template_name", "employmentAgreement")
      .eq("is_active", true)
      .single();

    if (templateError || !template) {
      console.error("Employment agreement template not found:", templateError);
      return res.status(404).json({
        error:
          "Employment agreement template not configured. Please contact your administrator.",
      });
    }

    // 2. Find or create the shared onboarding consent_documents row
    let { data: consentDoc, error: docError } = await supabase
      .from("consent_documents")
      .select("*")
      .eq("is_jobseeker_onboarding", true)
      .eq("template_id", template.id)
      .eq("is_active", true)
      .single();

    if (docError || !consentDoc) {
      // Create the shared onboarding document
      const { data: newDoc, error: createDocError } = await supabase
        .from("consent_documents")
        .insert({
          file_name: template.file_name,
          file_path: template.file_path,
          consent_mode: "autofill",
          autofill_fields: template.field_mappings,
          template_id: template.id,
          uploaded_by: userId,
          is_jobseeker_onboarding: true,
          is_active: true,
          version: 1,
        })
        .select()
        .single();

      if (createDocError || !newDoc) {
        console.error(
          "Error creating onboarding consent document:",
          createDocError
        );
        return res
          .status(500)
          .json({ error: "Failed to initialize employment agreement" });
      }
      consentDoc = newDoc;
    }

    // 3. Find existing consent_records for this user
    let { data: consentRecord, error: recordError } = await supabase
      .from("consent_records")
      .select("*")
      .eq("consentable_id", userId)
      .eq("consentable_type", "user")
      .eq("document_id", consentDoc.id)
      .eq("is_jobseeker_onboarding", true)
      .single();

    if (recordError || !consentRecord) {
      // Create consent record for this user
      const consentToken = generateConsentToken();
      const { data: newRecord, error: createRecordError } = await supabase
        .from("consent_records")
        .insert({
          document_id: consentDoc.id,
          consentable_id: userId,
          consentable_type: "user",
          status: "pending",
          consent_token: consentToken,
          is_jobseeker_onboarding: true,
          sent_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (createRecordError || !newRecord) {
        console.error(
          "Error creating onboarding consent record:",
          createRecordError
        );
        return res
          .status(500)
          .json({ error: "Failed to create employment agreement record" });
      }
      consentRecord = newRecord;

      // Send employment agreement email to the jobseeker
      try {
        const clientURL = process.env.CLIENT_URL || "http://localhost:5173";
        const userName =
          ((req.user?.user_metadata as Record<string, unknown>)
            ?.name as string) || "there";
        const userEmail = req.user?.email;

        if (userEmail) {
          const consentUrl = `${clientURL}/consent?token=${consentToken}`;
          const loginUrl = `${clientURL}/login`;

          const htmlContent = employmentAgreementHtmlTemplate({
            recipientName: userName,
            consentUrl,
            loginUrl,
          });
          const textContent = employmentAgreementTextTemplate({
            recipientName: userName,
            consentUrl,
            loginUrl,
          });

          const sgMail = (await import("@sendgrid/mail")).default;
          const { getNoReplyFromEmail } =
            await import("../middleware/emailNotifier.js");
          const fromEmail = getNoReplyFromEmail();

          await sgMail.send({
            to: userEmail,
            from: fromEmail,
            subject: "Action Required: Sign Your Employment Agreement",
            html: htmlContent,
            text: textContent,
          });
        }
      } catch (emailError) {
        // Don't fail the endpoint if email fails
        console.error("Error sending employment agreement email:", emailError);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        status: consentRecord.status,
        token: consentRecord.consent_token,
        completedAt: consentRecord.completed_at,
        consentedName: consentRecord.consented_name,
        document: {
          id: consentDoc.id,
          fileName: consentDoc.file_name,
          filePath: consentDoc.file_path,
          consentMode: consentDoc.consent_mode,
          version: consentDoc.version,
          createdAt: consentDoc.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Error in jobseeker onboarding consent endpoint:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
