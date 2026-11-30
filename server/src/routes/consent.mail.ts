import { emailNotifier } from "../middleware/emailNotifier.js";
import { supabase } from "../services/consent.client.js";
import { generateConsentEmail } from "../services/consent.email.js";

export const requestMail = emailNotifier({
  onSuccessEmail: async (req, res) => {
    const records = res.locals.consentRecords;
    const document = res.locals.consentDocument;
    const clientURL = process.env.CLIENT_URL || "http://localhost:5173";

    if (!records || !document) return null;

    const emailPromises = records.map(async (record: any) => {
      let recipientName = "Unknown";
      let recipientEmail = "";

      try {
        if (record.consentable_type === "client") {
          const { data: client } = await supabase
            .from("clients")
            .select("company_name, email_address1")
            .eq("id", record.consentable_id)
            .single();

          if (client) {
            recipientName = client.company_name;
            recipientEmail = client.email_address1;
          }
        } else if (record.consentable_type === "jobseeker_profile") {
          const { data: jobseeker } = await supabase
            .from("jobseeker_profiles")
            .select("first_name, last_name, email")
            .eq("id", record.consentable_id)
            .single();

          if (jobseeker) {
            recipientName = `${jobseeker.first_name} ${jobseeker.last_name}`;
            recipientEmail = jobseeker.email;
          }
        }
      } catch (error) {
        console.error("Error fetching recipient details:", error);
      }

      if (!recipientEmail) return null;

      const consentUrl = `${clientURL}/consent?token=${record.consent_token}`;
      const emailContent = generateConsentEmail(
        recipientName,
        document.file_name,
        consentUrl
      );

      return {
        to: recipientEmail,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
      };
    });

    const emails = await Promise.all(emailPromises);
    return emails.filter((email: any) => email !== null);
  },
});

export const resendMail = emailNotifier({
  onSuccessEmail: async (req, res) => {
    const records = res.locals.consentRecordsWithDetails;
    const clientURL = process.env.CLIENT_URL || "http://localhost:5173";

    if (!records) return null;

    const emails = records.map((record: any) => {
      if (!record.entityEmail) return null;

      const consentUrl = `${clientURL}/consent?token=${record.consent_token}`;
      const emailContent = generateConsentEmail(
        record.entityName,
        record.document_name,
        consentUrl
      );

      return {
        to: record.entityEmail,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
      };
    });

    return emails.filter((email: any) => email !== null);
  },
});
