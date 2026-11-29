// Consent, the screens that make things, in English and in French (R-7, gate):
//   /consent-dashboard/new          a consent request in three steps: who (clients or jobseekers), which document (a new
//                                   file, one made before, or an auto-fill template), to whom
//   /consent-dashboard/templates    the template page: the templates there are, making one (a PDF and where the name and
//                                   the date go), deleting one
//
// Both are worked as a person works them (clicking the cards, choosing the file, picking the people, clicking on the page
// of the PDF), and each save is pinned by the request body the browser sends, written here by hand: every key and value.
// After each save the rows the database holds (and the file the browser uploaded) are read back. The request is the
// super admin's (the only account the server lets make one); one journey shows what the admin, who is offered the same
// screen, gets: a refusal after all three steps. Everything a journey made is removed after it (`sweepConsent`); no
// mail is sent (the server's recorder takes it).
import { type Page } from "@playwright/test";
import { expect, signIn, test as base } from "../support/fixtures";
import { staff } from "../support/accounts";
import { screenText } from "../support/screen";
import { STAFF } from "../../server/tests/seed/ids.mjs";
import {
  answered,
  bodyOf,
  CONSENT,
  madeRows,
  onePagePdf,
  PEOPLE,
  rows,
  sweepConsent,
  watchConsentCalls,
} from "../support/consent-screens";

base.describe.configure({ mode: "serial" });

const NEW = "/consent-dashboard/new";
const TEMPLATES = "/consent-dashboard/templates";
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
const DAY = /\d{1,2}\/\d{1,2}\/\d{4}/g;

const pdf = async (name: string) => ({
  name,
  mimeType: "application/pdf",
  buffer: await onePagePdf(),
});

/** The steps' own text (the preview of the PDF is a picture), with the dates the page writes at run time masked. */
const stepText = async (page: Page) =>
  (await screenText(page, ".consent-creation-container")).replace(
    DAY,
    "<date>"
  );

const typeCard = (page: Page, which: "client" | "jobseeker") =>
  page.locator(".recipient-type-card").nth(which === "client" ? 0 : 1);

/** Opens the recipient window, picks people by the text in their row (in this order), and closes it. */
async function pickPeople(page: Page, ...names: string[]) {
  await page.locator(".recipients-section-header button").click();
  await expect(page.locator(".recipient-option").first()).toBeVisible();
  for (const name of names)
    await page.locator(".recipient-option", { hasText: name }).click();
  await page.locator(".modal-footer button").click();
  await expect(page.locator(".recipient-chip")).toHaveCount(names.length);
}

const nextStep = (page: Page) =>
  page.locator(".create-consent-card .card-header button.primary").click();
const createButton = (page: Page) =>
  page.locator(".recipient-submit-button button");

for (const language of ["en", "fr"] as const) {
  base.describe(`a request in ${language}`, () => {
    base.use({ language, storageState: ".auth/superadmin.json" });
    base.beforeAll(sweepConsent);
    base.afterEach(sweepConsent);

    base("a new file for two jobseekers", async ({ page }) => {
      const calls = watchConsentCalls(page);
      await page.goto(NEW);
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      expect(await stepText(page)).toMatchSnapshot([
        "consent",
        `create-step-1.${language}.txt`,
      ]);
      await typeCard(page, "jobseeker").click();
      // step 2 starts on "use one made before": the super admin has made two (the seed)
      await expect(
        page.locator(".existing-document-item").first()
      ).toBeVisible();
      expect(await stepText(page)).toMatchSnapshot([
        "consent",
        `create-step-2-existing.${language}.txt`,
      ]);
      await page.locator(".source-toggle-btn").first().click();
      await page
        .locator(".file-upload-area input[type=file]")
        .setInputFiles(await pdf("R7 Journey Upload.pdf"));
      await nextStep(page);
      await expect(page.locator(".recipients-section")).toBeVisible();
      expect(await stepText(page)).toMatchSnapshot([
        "consent",
        `create-step-3-empty.${language}.txt`,
      ]);
      await pickPeople(page, "Sam Sinclair", "Casey Cashman");
      expect(await stepText(page)).toMatchSnapshot([
        "consent",
        `create-step-3-two-people.${language}.txt`,
      ]);
      await createButton(page).click();
      const sent = await answered(calls.requests);
      const body = bodyOf(sent);
      expect(body.filePath).toMatch(
        new RegExp(`^${STAFF.superadmin.id}/\\d+/${UUID.source}\\.pdf$`)
      );
      expect({ ...body, filePath: "<path>" }).toEqual({
        fileName: "R7 Journey Upload.pdf",
        filePath: "<path>",
        recipientIds: [PEOPLE.sin, PEOPLE.cash],
        recipientType: "jobseeker_profile",
        consentMode: "standard",
      });
      // what is stored: the document, one record each, and the file the browser uploaded to the bucket
      const made = await madeRows();
      expect(made.documents).toHaveLength(1);
      expect(made.documents[0]).toMatchObject({
        file_name: "R7 Journey Upload.pdf",
        file_path: body.filePath,
        consent_mode: "standard",
        template_id: null,
        uploaded_by: STAFF.superadmin.id,
        is_active: true,
      });
      expect(
        made.records.map((r) => [
          r.consentable_id,
          r.consentable_type,
          r.status,
        ])
      ).toEqual([
        [PEOPLE.sin, "jobseeker_profile", "pending"],
        [PEOPLE.cash, "jobseeker_profile", "pending"],
      ]);
      // the page says so, then goes back to the list
      await expect(
        page.locator(".success-message, .toast").first()
      ).toBeVisible();
      await page.waitForURL("**/consent-dashboard");
    });

    base("a document made before, for a client", async ({ page }) => {
      const calls = watchConsentCalls(page);
      await page.goto(NEW);
      await typeCard(page, "client").click();
      await page
        .locator(".existing-document-item", { hasText: "client-terms.pdf" })
        .click();
      await nextStep(page);
      await pickPeople(page, "Pacific Test Warehousing Client");
      await createButton(page).click();
      const sent = await answered(calls.requests);
      expect(bodyOf(sent)).toEqual({
        fileName: "client-terms.pdf",
        filePath: "originals/test-consent.pdf",
        recipientIds: [PEOPLE.pacific],
        recipientType: "client",
        consentMode: "standard",
      });
      const made = await madeRows();
      expect(made.documents.map((d) => d.file_name)).toEqual([
        "client-terms.pdf",
      ]);
      expect(made.records.map((r) => r.consentable_type)).toEqual(["client"]);
    });

    base("an auto-fill template for one jobseeker", async ({ page }) => {
      const calls = watchConsentCalls(page);
      await page.goto(NEW);
      await typeCard(page, "jobseeker").click();
      await page.locator(".consent-mode-card").nth(1).click();
      await expect(
        page.locator(".existing-document-item", {
          hasText: "Seed Waiver Template",
        })
      ).toBeVisible();
      expect(await stepText(page)).toMatchSnapshot([
        "consent",
        `create-step-2-templates.${language}.txt`,
      ]);
      await page
        .locator(".existing-document-item", { hasText: "Seed Waiver Template" })
        .click();
      await nextStep(page);
      await pickPeople(page, "Hana Hybrid");
      await createButton(page).click();
      const sent = await answered(calls.requests);
      expect(bodyOf(sent)).toEqual({
        fileName: "autofill-agreement.pdf",
        filePath: "originals/autofill-agreement.pdf",
        recipientIds: [PEOPLE.hybrid],
        recipientType: "jobseeker_profile",
        consentMode: "autofill",
        templateId: CONSENT.templates.waiver,
      });
      const made = await madeRows();
      expect(made.documents[0]).toMatchObject({
        consent_mode: "autofill",
        template_id: CONSENT.templates.waiver,
      });
      expect(made.documents[0].autofill_fields).toHaveLength(2);
    });

    base("the buttons stay shut until the step is done", async ({ page }) => {
      const calls = watchConsentCalls(page);
      await page.goto(NEW);
      await typeCard(page, "jobseeker").click();
      await expect(
        page.locator(".existing-document-item").first()
      ).toBeVisible();
      // nothing chosen: the page does not let a person go on (both "next" buttons are shut)
      await expect(
        page.locator(".create-consent-card button.primary").first()
      ).toBeDisabled();
      expect(await stepText(page)).toMatchSnapshot([
        "consent",
        `create-step-2-nothing-chosen.${language}.txt`,
      ]);
      expect(calls.requests).toHaveLength(0);
      expect((await madeRows()).documents).toEqual([]);
    });
  });
}

// The recruiter director is offered the same screen (the page lists it for four roles) and the server answers every one of
// them but the super admin with a 403 after the last step (docs/role-access-control.md).
for (const language of ["en", "fr"] as const) {
  base.describe(`a request by a recruiter director in ${language}`, () => {
    base.use({ language });
    base.beforeAll(sweepConsent);
    base.afterEach(sweepConsent);

    base(
      "a recruiter director goes through the three steps and is refused (and signed out)",
      async ({ page }) => {
        // signed in afresh: the refusal below signs the person out of every session they have
        await signIn(page, staff.recruiter_director, true);
        const calls = watchConsentCalls(page);
        await page.goto(NEW);
        await typeCard(page, "client").click();
        await page.locator(".source-toggle-btn").first().click();
        await page
          .locator(".file-upload-area input[type=file]")
          .setInputFiles(await pdf("R7 Journey Director.pdf"));
        await nextStep(page);
        await pickPeople(page, "Northwind Test Staffing Client");
        await createButton(page).click();
        await expect(async () => {
          expect(calls.requests.length).toBe(1);
          expect((await calls.requests[0].response())?.status()).toBe(403);
        }).toPass({ timeout: 30_000 });
        // the client signs a person out on any 401 or 403 from the API (services/api/index.ts): the refusal does not
        // show as a message, the person lands on the sign-in page (inbox, R-7b)
        await page.waitForURL("**/login");
        expect(await madeRows()).toEqual({
          templates: [],
          documents: [],
          records: [],
        });
      }
    );
  });
}

// ---- the templates ---------------------------------------------------------------------------------------------------

for (const language of ["en", "fr"] as const) {
  base.describe(`templates in ${language}`, () => {
    base.use({ language, storageState: ".auth/superadmin.json" });
    base.beforeAll(sweepConsent);
    base.afterEach(sweepConsent);

    base("the page and the templates there are", async ({ page }) => {
      await page.goto(TEMPLATES);
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      await expect(page.locator(".template-existing-item")).toHaveCount(2);
      // the list of documents to choose from under "use existing" fills in after the page does
      await expect(page.locator(".existing-document-item")).toHaveCount(4);

      expect(
        (await screenText(page, ".content-container")).replace(DAY, "<date>")
      ).toMatchSnapshot(["consent", `templates-page.${language}.txt`]);
    });

    base(
      "make a template: upload, place a name and a date, save",
      async ({ page }) => {
        const calls = watchConsentCalls(page);
        await page.goto(TEMPLATES);
        await expect(page.locator(".template-existing-item")).toHaveCount(2);
        await page
          .locator(".consent-template-input-group input")
          .nth(0)
          .fill("R7 Journey Waiver");
        await page
          .locator(
            ".consent-template-input-group input, .consent-template-input-group textarea"
          )
          .nth(1)
          .fill("made by a journey");
        await page.locator(".source-toggle-btn").first().click();
        await page
          .locator(".file-upload-area input[type=file]")
          .setInputFiles(await pdf("R7 Journey Waiver.pdf"));
        const canvas = page.locator(".template-canvas canvas");
        await expect(canvas).toBeVisible();
        // the save button asks for a name field and a date field, each placed on the page
        const add = page.locator(".consent-template-field-actions button");
        await add.nth(0).click();
        const box = (await page.locator(".template-canvas").boundingBox())!;
        await page
          .locator(".template-canvas")
          .click({ position: { x: 92, y: 120 } });
        await add.nth(1).click();
        await page
          .locator(".template-canvas")
          .click({ position: { x: 230, y: 200 } });
        await expect(page.locator(".template-field-marker")).toHaveCount(2);
        await page
          .locator(".create-consent-card .card-header button.primary")
          .first()
          .click();
        const sent = await answered(calls.templateCreates);
        const body = bodyOf(sent);
        expect(body.filePath).toMatch(
          new RegExp(
            `^${STAFF.superadmin.id}/consent-templates/\\d+/${UUID.source}\\.pdf$`
          )
        );
        const fields = body.fieldMappings as Array<Record<string, any>>;
        expect(fields).toHaveLength(2);
        for (const f of fields) expect(f.id).toMatch(UUID);
        // where the clicks landed, in pixels of the page box (the click is inside the border: a pixel or two apart)
        const placed = fields.map((f) => ({
          x: f.xPct * box.width,
          y: f.yPct * box.height,
        }));
        expect(Math.abs(placed[0].x - 92)).toBeLessThan(4);
        expect(Math.abs(placed[0].y - 120)).toBeLessThan(4);
        expect(Math.abs(placed[1].x - 230)).toBeLessThan(4);
        expect(Math.abs(placed[1].y - 200)).toBeLessThan(4);
        expect(
          fields.map(({ id: _id, xPct: _x, yPct: _y, ...rest }) => rest)
        ).toEqual([
          {
            fieldType: "consentedName",
            label: expect.any(String),
            page: 1,
            size: 14,
          },
          {
            fieldType: "consentDate",
            label: expect.any(String),
            page: 1,
            size: 14,
          },
        ]);
        expect({
          ...body,
          filePath: "<path>",
          fieldMappings: "<2 fields>",
        }).toEqual({
          templateName: "R7 Journey Waiver",
          templateDescription: "made by a journey",
          fileName: "R7 Journey Waiver.pdf",
          filePath: "<path>",
          fieldMappings: "<2 fields>",
        });
        const made = await madeRows();
        expect(made.templates).toHaveLength(1);
        expect(made.templates[0]).toMatchObject({
          template_name: "R7 Journey Waiver",
          file_name: "R7 Journey Waiver.pdf",
          is_active: true,
          created_by: STAFF.superadmin.id,
        });
        // the list under the form is read through the client's one-minute request cache, which the save does not clear:
        // it still shows the two it had, and shows three after the page is opened again (R-7b)
        await expect(page.locator(".template-existing-item")).toHaveCount(2);
        await page.reload();
        await expect(page.locator(".template-existing-item")).toHaveCount(3);
      }
    );

    base(
      "the save button stays shut until the template has a name, a file and both fields placed",
      async ({ page }) => {
        const calls = watchConsentCalls(page);
        await page.goto(TEMPLATES);
        await expect(page.locator(".template-existing-item")).toHaveCount(2);
        await page
          .locator(".consent-template-input-group input")
          .nth(0)
          .fill("R7 Journey Empty");
        await expect(
          page
            .locator(".create-consent-card .card-header button.primary")
            .first()
        ).toBeDisabled();
        expect(calls.templateCreates).toHaveLength(0);
      }
    );

    base("delete a template: cancel, then confirm", async ({ page }) => {
      const { insertTemplate } = await import("../support/consent-screens");
      const made = await insertTemplate({ template_name: "R7 Journey Delete" });
      const calls = watchConsentCalls(page);
      await page.goto(TEMPLATES);
      const item = page.locator(".template-existing-item", {
        hasText: "R7 Journey Delete",
      });
      await expect(item).toBeVisible();
      await item.locator("button.danger").click();
      await page
        .locator(".confirmation-modal .modal-actions button")
        .nth(0)
        .click();
      await expect(page.locator(".confirmation-modal")).toHaveCount(0);
      expect(calls.templateDeletes).toHaveLength(0);
      await item.locator("button.danger").click();
      await page
        .locator(".confirmation-modal .modal-actions button")
        .nth(1)
        .click();
      const sent = await answered(calls.templateDeletes);
      expect(new URL(sent.url()).pathname).toBe(
        `/api/consent/templates/${made.id}`
      );
      // like the save, the delete leaves the list under the form as the request cache has it: the row is still drawn
      // until the page is opened again (R-7b)
      await expect(item).toHaveCount(1);
      await page.reload();
      await expect(page.locator(".template-existing-item")).toHaveCount(2);
      await expect(item).toHaveCount(0);
      expect(
        await rows("consent_document_templates", `id=eq.${made.id}`)
      ).toEqual([]);
    });
  });
}
