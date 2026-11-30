import {
  consentHtmlTemplate,
  generateConsentTextTemplate,
} from "../email-templates/consent-html.js";

/**
 * Generate consent email content
 */
export function generateConsentEmail(
  recipientName: string,
  documentName: string,
  consentUrl: string
) {
  const templateVars = {
    recipientName,
    documentName,
    consentUrl,
  };

  return {
    subject: `Digital Consent Request: ${documentName}`,
    html: consentHtmlTemplate(templateVars),
    text: generateConsentTextTemplate(templateVars),
  };
}
