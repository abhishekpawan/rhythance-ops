import { emailNotifier } from "../middleware/emailNotifier.js";
import { lookupConsentEntity } from "../services/consent.entity.js";
import { generateConsentEmail } from "../services/consent.email.js";

export const requestMail = emailNotifier({
  onSuccessEmail: async (req, res) => {
    const records = res.locals.consentRecords;
    const document = res.locals.consentDocument;
    const clientURL = process.env.CLIENT_URL || "http://localhost:5173";

    if (!records || !document) return null;

    const emailPromises = records.map(async (record: any) => {
      const { name: recipientName, email: recipientEmail } =
        await lookupConsentEntity(record);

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
