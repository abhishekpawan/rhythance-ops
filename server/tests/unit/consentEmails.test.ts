// The two pure e-mail builders of the consent module (R-7): what a signing request and an employment agreement request
// say. The e-mail goes out from routes/consent.ts with the link `{CLIENT_URL}/consent?token=...`; these functions only
// build the text. The HTML version escapes what a person typed (a company name, a document name); the plain-text
// version does not, because plain text has nothing to escape. The other consent logic (field setup, autofill, token and
// date checks) is inline in the route file and is pinned through the API (tests/pins/consent-*.test.ts); the split
// extracts it and adds its unit cases then.
import { describe, expect, it, vi } from "vitest";

// The imports below reach `services/portalSettings.ts` or `services/featureFlags.ts`, which exit the process when the
// Supabase address or key is unset (CI runs the unit step with no environment). Fake local values, set before those
// imports run, so the file loads anywhere and `dotenv` never fills them from `server/.env` (as in invoiceDates.test.ts).
vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
});
import {
  consentHtmlTemplate,
  generateConsentTextTemplate,
} from "../../src/email-templates/consent-html.js";
import {
  employmentAgreementHtmlTemplate,
  employmentAgreementTextTemplate,
} from "../../src/email-templates/employment-agreement-html.js";

const vars = {
  recipientName: "Nora North",
  documentName: "client-terms.pdf",
  consentUrl: "http://localhost:5173/consent?token=abc123",
};

describe("the signing request e-mail", () => {
  it("names the person and the document and carries the link, in both versions", () => {
    const html = consentHtmlTemplate(vars);
    const text = generateConsentTextTemplate(vars);
    for (const body of [html, text]) {
      expect(body).toContain("Nora North");
      expect(body).toContain("client-terms.pdf");
    }
    // the HTML writes the link through Handlebars, which escapes the "=" of the query
    expect(html).toContain("http://localhost:5173/consent?token&#x3D;abc123");
    expect(text).toContain(vars.consentUrl);
    expect(text.startsWith("Digital Consent Request\n\nHi Nora North,")).toBe(
      true
    );
    expect(text).toContain(
      `Document: client-terms.pdf\n\nReview and provide your consent here:\n${vars.consentUrl}`
    );
  });

  it("escapes a name that holds markup in the HTML version only", () => {
    const risky = {
      ...vars,
      recipientName: '<b>Nora</b> & "Co"',
      documentName: "<script>x</script>.pdf",
    };
    const html = consentHtmlTemplate(risky);
    expect(html).not.toContain("<script>x</script>");
    expect(html).not.toContain("<b>Nora</b>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&amp;");
    expect(generateConsentTextTemplate(risky)).toContain(
      "<script>x</script>.pdf"
    );
  });

  it("says the link expires, though nothing in the code expires it (docs/features/digital-consent.md)", () => {
    expect(generateConsentTextTemplate(vars)).toContain(
      "It will expire after a certain period"
    );
  });
});

describe("the employment agreement e-mail", () => {
  const agreement = {
    recipientName: "Sunny Signup",
    consentUrl: "http://localhost:5173/consent?token=def456",
    loginUrl: "http://localhost:5173/login",
  };
  it("carries the name, the signing link and the sign-in link, in both versions", () => {
    const html = employmentAgreementHtmlTemplate(agreement);
    const text = employmentAgreementTextTemplate(agreement);
    for (const body of [html, text]) {
      expect(body).toContain("Sunny Signup");
      expect(body).toContain(agreement.loginUrl);
    }
    expect(html).toContain("http://localhost:5173/consent?token&#x3D;def456");
    expect(text).toContain(agreement.consentUrl);
  });
});
