// Consent, the pages a recipient sees, in English and in French (R-7, gate):
//   /consent?token=...       the public signing page: every state of a token, and signing (standard and auto-fill)
//   /onboarding-consent      a jobseeker's employment agreement: the page after sign-in, and signing it
//
// The seeded tokens (server/tests/seed/data.sql) are opened as they are; every journey that signs makes its own record
// (and removes it after), so a seeded record stays as it was. What is sent when a person signs is written here by hand
// (`{ token, consentedName }`) and compared with the request the browser made; the row the database holds is read back.
// Dates the page writes at run time are masked, in both languages.
// The PDF itself is not read (the viewer draws it on a canvas): the page's own text is.
import { type Page } from "@playwright/test";
import { expect, test as base } from "../support/fixtures";
import { signupJobseeker, PASSWORD } from "../support/accounts";
import {
  answered,
  bodyOf,
  CONSENT,
  insertDocument,
  insertRecord,
  insertTemplate,
  madeRows,
  patchRows,
  PEOPLE,
  rows,
  signupUserId,
  sweepConsent,
  textOf,
  unsign,
  watchConsentCalls,
  WORDS,
} from "../support/consent-screens";

base.describe.configure({ mode: "serial" });

// the page writes its dates in the page's language: "November 1, 2026 at 10:00 AM" and "1 novembre 2026 à 10 h 00"
const DATE =
  /[A-Z][a-z]+ \d{1,2}, \d{4}(,| at) \d{1,2}:\d{2}\s?[AP]M|\d{1,2} \p{L}+ \d{4} à \d{1,2} h \d{2}/gu;

/**
 * The details of the document as the loaded page draws them. The loading skeleton has an info grid too (made of skeleton
 * blocks), so a wait for `.ccp-info-grid` alone is over while the page is still loading: with a slow answer the next
 * line then waited 30 s for a PDF the error screen never draws (inbox 111, the French "document switched off" case).
 */
const LOADED_INFO = ".ccp-info-grid:not(:has(.ccp-skeleton-text))";

/** The signing page once it has settled: the details are drawn and the PDF is either shown or has failed. */
async function signingPage(page: Page) {
  await expect(
    page.locator(`${LOADED_INFO}, .ccp-error-container`).first()
  ).toBeVisible();
  if (await page.locator(LOADED_INFO).count()) {
    // the PDF viewer settles one way or the other
    await expect(
      page.locator(".ccp-pdf-viewer canvas, .ccp-pdf-error").first()
    ).toBeVisible({ timeout: 30_000 });
  }
  return (await textOf(page.locator(".ccp-page"))).replace(DATE, "<date>");
}

const TOKENS: Array<[string, string]> = [
  ["jobseeker, not signed", CONSENT.records.cashPending.token],
  ["client, not signed", CONSENT.records.pacificPending.token],
  ["signed, a stored copy", CONSENT.records.sinCompleted.token],
  ["signed, auto-fill", CONSENT.records.etCompleted.token],
  ["expired", CONSENT.records.sinExpired.token],
  ["auto-fill, not signed", CONSENT.records.hybridPending.token],
  ["document switched off", CONSENT.records.corpRetired.token],
  ["a token nobody has", "no-such-token"],
];

for (const language of ["en", "fr"] as const) {
  base.describe(`the signing page in ${language}`, () => {
    base.use({ language });
    base.beforeAll(sweepConsent);
    base.afterEach(sweepConsent);

    for (const [name, token] of TOKENS) {
      base(`a token: ${name}`, async ({ page }) => {
        await page.goto(`/consent?token=${token}`);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        expect(await signingPage(page)).toMatchSnapshot([
          "consent",
          `sign-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${language}.txt`,
        ]);
        // looking changed nothing
        expect((await madeRows()).records).toEqual([]);
      });
    }

    base(
      "the date a record was signed is written in the page language",
      async ({ page }) => {
        await page.goto(`/consent?token=${CONSENT.records.sinCompleted.token}`);
        await signingPage(page);
        const completion = page.locator(".ccp-completion-value").last();
        await expect(completion).toHaveText(
          language === "fr"
            ? /^\d{1,2} octobre 2026 à \d{1,2} h \d{2}$/
            : /^October \d{1,2}, 2026 at \d{1,2}:\d{2} [AP]M$/
        );
      }
    );

    base("no token in the address", async ({ page }) => {
      await page.goto("/consent");
      expect(await signingPage(page)).toMatchSnapshot([
        "consent",
        `sign-no-token.${language}.txt`,
      ]);
    });

    base(
      "a stored file path written with HTML entities still shows its PDF (the page decodes it before asking storage)",
      async ({ page }) => {
        const doc = await insertDocument({
          file_name: "R7 Journey entities.pdf",
          file_path: "originals&#x2F;autofill-agreement.pdf",
        });
        const rec = await insertRecord(doc.id, {
          consent_token: "r7-journey-entity-path",
        });
        await page.goto(`/consent?token=${rec.consent_token}`);
        await signingPage(page);
        await expect(
          page.locator(".ccp-pdf-viewer canvas").first()
        ).toBeVisible();
        await expect(page.locator(".ccp-pdf-error")).toHaveCount(0);
      }
    );

    base(
      "a name that is too short is refused by the page, by the field, and nothing is sent",
      async ({ page }) => {
        const doc = await insertDocument({ file_name: "R7 Journey short.pdf" });
        const rec = await insertRecord(doc.id);
        const calls = watchConsentCalls(page);
        await page.goto(`/consent?token=${rec.consent_token}`);
        await signingPage(page);
        await page.locator("#consentedName").fill("C");
        await page.locator(".ccp-checkbox-label input").check();
        await page.locator("button.ccp-button-primary").click();
        // the refusal is said by the name field and the page stays (R-7b step 4)
        const refusal = page.locator(".ccp-form-section .ccp-error-message");
        await expect(refusal).toBeVisible();
        await expect(page.locator(".ccp-error-container")).toHaveCount(0);
        await expect(page.locator("#consentedName")).toBeVisible();
        expect(await textOf(refusal)).toMatchSnapshot([
          "consent",
          `sign-short-name.${language}.txt`,
        ]);
        expect(calls.submits).toHaveLength(0);
        expect(
          (await rows("consent_records", `id=eq.${rec.id}`))[0].status
        ).toBe("pending");
      }
    );

    base(
      "the document switched off after the page was opened: the server refuses, the field says so and the page stays",
      async ({ page }) => {
        const doc = await insertDocument({ file_name: "R7 Journey off.pdf" });
        const rec = await insertRecord(doc.id, {
          consent_token: "r7-journey-switched-off-late",
        });
        const calls = watchConsentCalls(page);
        await page.goto(`/consent?token=${rec.consent_token}`);
        await signingPage(page);
        await patchRows("consent_documents", `id=eq.${doc.id}`, {
          is_active: false,
        });
        await page.locator("#consentedName").fill("Casey Cashman");
        await page.locator(".ccp-checkbox-label input").check();
        await page.locator("button.ccp-button-primary").click();
        const refusal = page.locator(".ccp-form-section .ccp-error-message");
        await expect(refusal).toBeVisible();
        expect(calls.submits).toHaveLength(1);
        expect((await calls.submits[0].response())?.status()).toBe(400);
        await expect(page.locator(".ccp-error-container")).toHaveCount(0);
        await expect(page.locator("#consentedName")).toHaveValue(
          "Casey Cashman"
        );
        expect(await textOf(refusal)).toMatchSnapshot([
          "consent",
          `sign-refused-switched-off.${language}.txt`,
        ]);
        expect(
          (await rows("consent_records", `id=eq.${rec.id}`))[0].status
        ).toBe("pending");
      }
    );

    base(
      "signed somewhere else after the page was opened: the server says so and the page reloads to show it signed",
      async ({ page }) => {
        const doc = await insertDocument({ file_name: "R7 Journey twice.pdf" });
        const rec = await insertRecord(doc.id, {
          consent_token: "r7-journey-signed-elsewhere",
        });
        await page.goto(`/consent?token=${rec.consent_token}`);
        await signingPage(page);
        await patchRows("consent_records", `id=eq.${rec.id}`, {
          status: "completed",
          consented_name: "Already Signed",
          completed_at: "2026-11-01T10:00:00Z",
        });
        await page.locator("#consentedName").fill("Casey Cashman");
        await page.locator(".ccp-checkbox-label input").check();
        await page.locator("button.ccp-button-primary").click();
        await expect(page.locator(".ccp-completion-section")).toBeVisible();
        await expect(page.locator(".ccp-status-label")).toHaveText(
          WORDS[language].signed
        );
        expect(
          (await rows("consent_records", `id=eq.${rec.id}`))[0].consented_name
        ).toBe("Already Signed");
      }
    );

    base(
      "signing a standard document: the body sent, the row stored, the page after",
      async ({ page }) => {
        const doc = await insertDocument({ file_name: "R7 Journey sign.pdf" });
        const rec = await insertRecord(doc.id, {
          consentable_id: PEOPLE.cash,
          consent_token: "r7-journey-sign-standard",
        });
        const calls = watchConsentCalls(page);
        await page.goto(`/consent?token=${rec.consent_token}`);
        await signingPage(page);
        await page.locator("#consentedName").fill("  Casey Cashman ");
        await page.locator(".ccp-checkbox-label input").check();
        await page.locator("button.ccp-button-primary").click();
        const sent = await answered(calls.submits);
        expect(bodyOf(sent)).toEqual({
          token: "r7-journey-sign-standard",
          consentedName: "Casey Cashman",
        });
        await expect(page.locator(".ccp-completion-section")).toBeVisible();
        await expect(page.locator(".ccp-status-label")).toHaveText(
          WORDS[language].signed
        );
        expect(
          (await textOf(page.locator(".ccp-page"))).replace(DATE, "<date>")
        ).toMatchSnapshot(["consent", `sign-done-standard.${language}.txt`]);
        const stored = (await rows("consent_records", `id=eq.${rec.id}`))[0];
        expect({
          status: stored.status,
          name: stored.consented_name,
          hasTime: !!stored.completed_at,
          hasAddress: !!stored.ip_address,
          copy: stored.filled_document_file_path,
        }).toEqual({
          status: "completed",
          name: "Casey Cashman",
          hasTime: true,
          hasAddress: true,
          copy: null,
        });
        // opening the link again shows it as signed
        await page.goto(`/consent?token=${rec.consent_token}`);
        await expect(page.locator(".ccp-completion-section")).toBeVisible();
      }
    );

    base(
      "signing an auto-fill document stores the record's own copy of the PDF",
      async ({ page }) => {
        const rec = await insertRecord(CONSENT.documents.autofill, {
          consentable_id: PEOPLE.cash,
          consent_token: "r7-journey-sign-autofill",
        });
        const calls = watchConsentCalls(page);
        await page.goto(`/consent?token=${rec.consent_token}`);
        await signingPage(page);
        await page.locator("#consentedName").fill("Casey Cashman");
        await page.locator(".ccp-checkbox-label input").check();
        await page.locator("button.ccp-button-primary").click();
        const sent = await answered(calls.submits);
        expect(bodyOf(sent)).toEqual({
          token: "r7-journey-sign-autofill",
          consentedName: "Casey Cashman",
        });
        await expect(page.locator(".ccp-completion-section")).toBeVisible();
        const stored = (await rows("consent_records", `id=eq.${rec.id}`))[0];
        expect(stored.status).toBe("completed");
        expect(stored.filled_document_file_path).toMatch(
          new RegExp(
            `^filled-consents/${rec.id}/\\d+_autofill-agreement_consent_`
          )
        );
      }
    );
  });
}

// ---- the jobseeker's employment agreement ------------------------------------------------------------------------------

for (const language of ["en", "fr"] as const) {
  base.describe(`the employment agreement in ${language}`, () => {
    base.use({ language });
    base.beforeAll(sweepConsent);
    base.afterEach(async () => {
      await sweepConsent();
      await unsign(await signupUserId());
    });

    base(
      "a jobseeker signs in, reads the agreement, signs it and moves on",
      async ({ page }) => {
        // the seed has no employmentAgreement template on purpose (the jobseeker screens read it on every sign-in)
        await insertTemplate({
          template_name: "employmentAgreement",
          file_name: "employment-agreement.pdf",
        });
        const calls = watchConsentCalls(page);
        await page.goto("/login");
        await page.locator("#email").fill(signupJobseeker.email);
        await page.locator("#password").fill(PASSWORD);
        await page.locator('form button[type="submit"]').click();
        await page.waitForURL("**/onboarding-consent");
        await expect(page.locator(".ccp-info-grid")).toBeVisible();
        await expect(
          page.locator(".ccp-pdf-viewer canvas, .ccp-pdf-error").first()
        ).toBeVisible({ timeout: 30_000 });
        expect(
          (await textOf(page.locator(".obc-page"))).replace(DATE, "<date>")
        ).toMatchSnapshot(["consent", `onboarding-form.${language}.txt`]);
        // the page asked the server for the record, which made it (and the shared document)
        const made = await madeRows();
        expect(made.documents).toHaveLength(1);
        expect(made.records).toHaveLength(1);
        expect(made.records[0].is_jobseeker_onboarding).toBe(true);
        expect(made.records[0].consentable_type).toBe("user");
        const token = made.records[0].consent_token as string;

        await page.locator("#consentedName").fill("Sunny Signup");
        await page.locator(".ccp-checkbox-label input").check();
        await page.locator("button.ccp-button-primary").click();
        const sent = await answered(calls.submits);
        expect(bodyOf(sent)).toEqual({ token, consentedName: "Sunny Signup" });
        // signed: the app moves the jobseeker to the profile form (no profile yet)
        await page.waitForURL("**/profile/create");
        const after = (await madeRows()).records[0];
        expect(after.status).toBe("completed");
        expect(after.consented_name).toBe("Sunny Signup");
      }
    );
  });
}
