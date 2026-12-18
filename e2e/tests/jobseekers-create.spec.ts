// Jobseekers, the Create Profile form as staff and as a jobseeker, the staff drafts and the Edit Profile form (R-9, gate), in
// English and in French.
//   /profile/create                         the five-step form (a jobseeker's own has four: no pay step)
//   /jobseekers/drafts/edit/:id             a saved draft opened in the same form
//   /jobseekers/:id/edit                    the same form on a stored profile
//
// The form is worked as a person works it (typing, choosing in the lists, uploading two files), and each save is pinned by
// the request body the browser sends, written here by hand: every key and value the form holds when the person presses the
// button. Each Next saves the draft, so the draft bodies are pinned step by step. After each save the row the database holds
// is read back. What is sent is the same in both languages; only the words on the screen differ.
//
// The tests run one after the other (they write profiles, drafts, accounts and files, and the list journeys read them):
// everything a test made is removed after it (`sweepJobseekers`).
import { type Page } from "@playwright/test";
import { expect, test as base } from "../support/fixtures";
import { PASSWORD } from "../support/accounts";
import { STAFF } from "../../server/tests/seed/ids.mjs";
import {
  answered,
  bodyOf,
  choose,
  createJobseekerAccount,
  createProfileThroughServer,
  DRAFT,
  documentsOf,
  fill,
  formText,
  nextButton,
  nextEmail,
  PDF,
  profileRow,
  savedDrafts,
  savedProfiles,
  sweepJobseekers,
  watchJobseekerCalls,
} from "../support/jobseeker-screens";
import {
  mailCount,
  newMails,
  setAgreementSigned,
} from "../support/position-screens";

base.describe.configure({ mode: "serial" });

const CREATE = "/profile/create";

/** The form open and ready. */
async function openCreate(page: Page, language: string, path = CREATE) {
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  await expect(page.locator("#firstName")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

/** The text of the step on the screen, one line per block. */
const stepText = async (page: Page) =>
  (await page.locator(".form-content").innerText())
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n") + "\n";

/** Every message under a field, as lines in the order of the screen. */
const errorText = async (page: Page) =>
  (await page.locator(".form-content .error-message").allInnerTexts())
    .map((l) => l.replace(/\s+/g, " ").trim())
    .join("\n") + "\n";

const BIO = "R9 journey profile. Synthetic. ".repeat(4).trim();

/** What a person types on step 1 (the e-mail is made for the test). */
async function stepOne(
  page: Page,
  email: string,
  over: Record<string, string> = {}
) {
  const v = {
    firstName: "R9",
    lastName: "Journey",
    dob: "1990-05-05",
    mobile: "+1 555 555 0600",
    licenseNumber: "R9-LIC-1",
    sinNumber: "130692544",
    ...over,
  };
  await fill(page, "firstName", v.firstName);
  await fill(page, "lastName", v.lastName);
  await fill(page, "dob", v.dob);
  if (email) await fill(page, "email", email);
  await fill(page, "mobile", v.mobile);
  await fill(page, "licenseNumber", v.licenseNumber);
  await fill(page, "sinNumber", v.sinNumber);
}
async function stepTwo(page: Page) {
  await expect(page.locator("#street")).toBeVisible();
  await fill(page, "street", "9 Journey Street");
  await fill(page, "city", "Toronto");
  await fill(page, "province", "ON");
  await fill(page, "postalCode", "M5V 0A9");
}
async function stepThree(page: Page) {
  await expect(page.locator("#bio")).toBeVisible();
  await fill(page, "workPreference", "Warehouse and driving work, days");
  await fill(page, "bio", BIO);
  await choose(page, "licenseType", "G");
  await choose(page, "experience", "6-12 Months");
}
async function stepFour(page: Page) {
  await expect(page.locator("#payrateType")).toBeVisible();
  await fill(page, "payRate", "20.50");
  await choose(page, "paymentMethod", "SIN-Direct Deposit");
}
async function upload(page: Page, index: number, name: string) {
  await page.locator(`#documentFile-${index}`).setInputFiles({
    name,
    mimeType: "application/pdf",
    buffer: PDF,
  });
  await expect(page.locator(".document-list")).toContainText(name);
}

/** What each step has typed in it by now, as the draft body carries it. */
const typed = (email: string) => ({
  firstName: "R9",
  lastName: "Journey",
  dob: "1990-05-05",
  email,
  billingEmail: "",
  mobile: "+1 555 555 0600",
  licenseNumber: "R9-LIC-1",
  passportNumber: "",
  sinNumber: "130692544",
  sinExpiry: "",
  workPermitUci: "",
  workPermitExpiry: "",
  businessNumber: "",
  corporationName: "",
});
const blank = {
  street: "",
  city: "",
  province: "",
  postalCode: "",
  workPreference: "",
  bio: undefined,
  licenseType: "",
  experience: "",
  manualDriving: "NA",
  availability: "Full-Time",
  weekendAvailability: false,
  payrateType: "Hourly",
  billRate: "0",
  payRate: "",
  paymentMethod: "",
  hstGst: "",
  cashDeduction: "0",
  sinPayrollHoursCap: "",
  overtimeEnabled: false,
  overtimeHours: "",
  overtimeBillRate: "",
  overtimePayRate: "",
  documents: [],
};
const address = {
  street: "9 Journey Street",
  city: "Toronto",
  province: "ON",
  postalCode: "M5V 0A9",
};
const qualifications = {
  workPreference: "Warehouse and driving work, days",
  bio: BIO,
  licenseType: "G",
  experience: "6-12 Months",
};
const pay = { payRate: "20.50", paymentMethod: "SIN-Direct Deposit" };

for (const language of ["en", "fr"] as const) {
  base.describe(`create as staff in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepJobseekers);
    base.afterEach(sweepJobseekers);

    base(
      "the empty form as text, and what Next says to an empty step",
      async ({ page }) => {
        await openCreate(page, language);
        expect(await stepText(page)).toMatchSnapshot([
          "jobseekers",
          `create-step1.${language}.txt`,
        ]);
        expect(await formText(page)).toMatchSnapshot([
          "jobseekers",
          `create-empty.${language}.txt`,
        ]);
        await nextButton(page).click();
        await expect(
          page.locator(".form-content .error-message").first()
        ).toBeVisible();
        expect(await errorText(page)).toMatchSnapshot([
          "jobseekers",
          `create-errors1.${language}.txt`,
        ]);
        // a SIN that fails the check digit, a date of birth under 18, a UCI of the wrong length
        await fill(page, "firstName", "R9");
        await fill(page, "lastName", "Journey");
        await fill(page, "email", nextEmail("errors"));
        await fill(page, "mobile", "+1 555 555 0600");
        await fill(page, "licenseNumber", "R9-LIC-1");
        await fill(page, "dob", "2020-01-01");
        await fill(page, "sinNumber", "130692545");
        await nextButton(page).click();
        await expect(
          page.locator(".form-content .error-message").first()
        ).toBeVisible();
        expect(await errorText(page)).toMatchSnapshot([
          "jobseekers",
          `create-errors2.${language}.txt`,
        ]);
        await fill(page, "dob", "1990-05-05");
        await fill(page, "sinNumber", "900000001");
        await nextButton(page).click();
        await expect(
          page.locator(".form-content .error-message").first()
        ).toBeVisible();
        expect(await errorText(page)).toMatchSnapshot([
          "jobseekers",
          `create-errors3.${language}.txt`,
        ]);
        expect(await savedDrafts()).toEqual([]);
      }
    );

    base(
      "an e-mail that has a profile or a draft is refused on the first step",
      async ({ page }) => {
        await openCreate(page, language);
        const settled = async () => {
          // the message reads "Checking..." ("Vérification...") while the e-mail is looked up
          await expect(page.locator(".availability-message")).toBeVisible();
          await expect(page.locator(".availability-message")).not.toHaveText(
            language === "fr" ? "Vérification..." : "Checking..."
          );
        };
        await fill(page, "email", "jobseeker.cash@example.test");
        await settled();
        const profileMessage = await page
          .locator(".email-validation-container")
          .innerText();
        await fill(page, "email", "draft.one@example.test");
        await settled();
        await expect(
          page.locator(".email-validation-container button")
        ).toBeVisible();
        await expect(page.locator(".availability-message")).not.toHaveText(
          profileMessage.split("\n")[0]
        );
        const draftMessage = await page
          .locator(".email-validation-container")
          .innerText();
        await fill(page, "email", nextEmail("free"));
        await settled();
        const free = await page
          .locator(".email-validation-container")
          .innerText();
        const clean = (s: string) => s.replace(/\s+/g, " ").trim();
        expect(
          [clean(profileMessage), clean(draftMessage), clean(free)].join("\n") +
            "\n"
        ).toMatchSnapshot([
          "jobseekers",
          `create-email-messages.${language}.txt`,
        ]);
      }
    );

    base(
      "a staff member makes a profile: five steps, a draft saved at each, two documents, one create",
      async ({ page }) => {
        const calls = watchJobseekerCalls(page);
        const email = nextEmail("staff");
        await openCreate(page, language);
        await stepOne(page, email);
        await expect(page.locator(".availability-message")).toBeVisible();
        await nextButton(page).click();
        await stepTwo(page);
        expect(await stepText(page)).toMatchSnapshot([
          "jobseekers",
          `create-step2.${language}.txt`,
        ]);
        await nextButton(page).click();
        await stepThree(page);
        expect(await stepText(page)).toMatchSnapshot([
          "jobseekers",
          `create-step3.${language}.txt`,
        ]);
        await nextButton(page).click();
        await stepFour(page);
        expect(await stepText(page)).toMatchSnapshot([
          "jobseekers",
          `create-step4.${language}.txt`,
        ]);
        await nextButton(page).click();
        await expect(page.locator("#documentFile-1")).toBeAttached();
        expect(await stepText(page)).toMatchSnapshot([
          "jobseekers",
          `create-step5.${language}.txt`,
        ]);

        // the draft: one POST on the first Next, then a PUT of the same draft on each of the others
        await expect(async () =>
          expect(calls.draftSaves.length).toBe(4)
        ).toPass();
        const [first, ...others] = calls.draftSaves;
        expect(first.method()).toBe("POST");
        expect(others.map((r) => r.method())).toEqual(["PUT", "PUT", "PUT"]);
        const draftId = (await (await first.response())!.json()).draft
          .id as string;
        for (const r of others)
          expect(r.url()).toMatch(
            new RegExp(`/api/jobseekers/drafts/${draftId}$`)
          );
        const sent = calls.draftSaves.map(bodyOf);
        expect(sent[0]).toEqual({
          ...typed(email),
          ...blank,
          bio: undefined,
          currentStep: 1,
        });
        expect(sent[1]).toEqual({
          ...typed(email),
          ...blank,
          ...address,
          id: draftId,
          currentStep: 2,
        });
        expect(sent[2]).toEqual({
          ...typed(email),
          ...blank,
          ...address,
          ...qualifications,
          id: draftId,
          currentStep: 3,
        });
        expect(sent[3]).toEqual({
          ...typed(email),
          ...blank,
          ...address,
          ...qualifications,
          ...pay,
          id: draftId,
          currentStep: 4,
        });
        const drafts = await savedDrafts();
        expect(drafts).toHaveLength(1);
        expect(drafts[0].email).toBe(email);
        expect(drafts[0].current_step).toBe(4);
        expect(drafts[0].created_by_user_id).toBe(STAFF.admin.id);

        // two documents (the form holds a row for the SIN and one for the government ID), then the create
        await upload(page, 0, "sin.pdf");
        await upload(page, 1, "id.pdf");
        const mails = mailCount();
        await page.locator('.form-navigation button[type="submit"]').click();
        const create = await answered(calls.creates);
        const body = bodyOf(create);
        expect(documentsOf(body)).toEqual([
          {
            documentType: "sin",
            documentTitle: "",
            documentNotes: "",
            documentPath: "<user>/sin/<uuid>.pdf",
            documentFileName: "sin.pdf",
            id: "<id>",
          },
          {
            documentType: "government_id",
            documentTitle: "",
            documentNotes: "",
            documentPath: "<user>/government_id/<uuid>.pdf",
            documentFileName: "id.pdf",
            id: "<id>",
          },
        ]);
        expect({ ...body, documents: undefined }).toEqual({
          ...typed(email),
          ...blank,
          ...address,
          ...qualifications,
          ...pay,
          documents: undefined,
        });

        // the stored row, and the sign-in account's page with the password it was given
        await page.waitForURL("**/jobseekers/profile/account-created");
        const [row] = await savedProfiles();
        expect(row.email).toBe(email);
        expect(row.verification_status).toBe("pending");
        expect(row.created_by_user_id).toBe(STAFF.admin.id);
        expect(row.pay_rate).toBe("20.50");
        expect(row.bill_rate).toBe("0");
        expect(row.payment_method).toBe("SIN-Direct Deposit");
        expect(row.cash_deduction).toBe("0");
        expect(row.sin_payroll_hours_cap).toBeNull();
        expect(row.employee_id).toBeNull();
        expect(row.documents).toHaveLength(2);
        const made = await (await create.response())!.json();
        expect(made.accountCreated).toBe(true);
        expect(made.email).toBe(email);
        await expect(page.locator("body")).toContainText(email);
        const accountText = (await page.locator("body").innerText())
          .split("\n")
          .map((l) => l.replace(/\s+/g, " ").trim())
          .filter(Boolean)
          .join("\n")
          .replace(made.password, "<password>")
          .replace(email, "<email>");
        expect(accountText + "\n").toMatchSnapshot([
          "jobseekers",
          `account-created.${language}.txt`,
        ]);
        // the Profile Details tab: a missing value, a yes and a no, each in its own word (R-9b step 4)
        await page.locator(".tab-button").nth(1).click();
        await expect(page.locator(".detail-item").first()).toBeVisible();
        const detailsText = (await page.locator(".detail-item").allInnerTexts())
          .map((l) => l.replace(/\s+/g, " ").trim())
          .join("\n")
          .replaceAll(email, "<email>");
        expect(detailsText + "\n").toMatchSnapshot([
          "jobseekers",
          `account-created-details.${language}.txt`,
        ]);
        // the draft went with the create, one welcome message was recorded for the new address
        expect(await savedDrafts()).toEqual([]);
        const sentMails = await newMails(mails, 1);
        expect(sentMails.map((m) => m.to)).toEqual([[email]]);
      }
    );

    base(
      "a draft kept on the way: Save Draft, the list shows it, opening it brings the form back at its step",
      async ({ page }) => {
        const calls = watchJobseekerCalls(page);
        const email = nextEmail("draft");
        await openCreate(page, language);
        await stepOne(page, email);
        await expect(page.locator(".availability-message")).toBeVisible();
        await page
          .locator(
            ".app-header button.secondary, .page-header button.secondary, header button.secondary"
          )
          .first()
          .click();
        await answered(calls.draftSaves);
        expect(bodyOf(calls.draftSaves[0])).toEqual({
          ...typed(email),
          ...blank,
          bio: undefined,
          currentStep: 1,
        });
        const [draft] = await savedDrafts();
        expect(draft.email).toBe(email);
        expect(draft.created_by_user_id).toBe(STAFF.admin.id);
        await page.goto("/jobseekers/drafts");
        await expect(
          page.locator("table tbody tr").filter({ hasText: email })
        ).toBeVisible();
        // opening it: the boxes hold what was typed
        await page.goto(`/jobseekers/drafts/edit/${draft.id}`);
        await expect(page.locator("#firstName")).toHaveValue("R9");
        await page.waitForLoadState("networkidle");
        expect(await formText(page)).toMatchSnapshot([
          "jobseekers",
          `draft-edit-step1.${language}.txt`,
        ]);
        // an id nobody has
        await page.goto(
          "/jobseekers/drafts/edit/00000000-0000-4000-8000-0000000000ee"
        );
        await page.waitForLoadState("networkidle");
        expect(
          (await page.locator("body").innerText())
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 400) + "\n"
        ).toMatchSnapshot(["jobseekers", `draft-edit-unknown.${language}.txt`]);
        expect(DRAFT.recruiter).toBeDefined();
      }
    );
  });
}

for (const language of ["en", "fr"] as const) {
  base.describe(`edit a profile as staff in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepJobseekers);
    base.afterEach(sweepJobseekers);

    base(
      "the stored profile fills the form; a changed street is saved with the whole form",
      async ({ page }) => {
        const calls = watchJobseekerCalls(page);
        const made = await createProfileThroughServer("edit");
        const id = made.profile.id as string;
        await page.goto(`/jobseekers/${id}/edit`);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await expect(page.locator("#firstName")).toHaveValue("R9");
        await page.waitForLoadState("networkidle");
        expect(await formText(page)).toMatchSnapshot([
          "jobseekers",
          `edit-step1.${language}.txt`,
        ]);
        await nextButton(page).click();
        await expect(page.locator("#street")).toHaveValue("9 Journey Street");
        await fill(page, "street", "10 Changed Street");
        // One press of Update Profile, right after the Next and the typing, is enough (inbox 164: the form used to ignore it
        // for 1.5 seconds), and nothing was sent before it.
        expect(calls.updates).toHaveLength(0);
        await page.locator('.form-navigation button[type="submit"]').click();
        await expect.poll(() => calls.updates.length).toBe(1);
        const update = await answered(calls.updates);
        expect(update.url()).toMatch(
          new RegExp(`/api/jobseekers/profile/${id}/update$`)
        );
        const body = bodyOf(update);
        expect({ ...body, documents: undefined }).toEqual({
          ...typed(made.email),
          lastName: "Journey edit",
          licenseNumber: "R9-LIC-0001",
          ...blank,
          ...address,
          street: "10 Changed Street",
          ...qualifications,
          ...pay,
          documents: undefined,
        });
        expect(body.documents.map((d: any) => d.documentType)).toEqual([
          "sin",
          "government_id",
        ]);
        await page.waitForURL("**/jobseeker-management");
        const row = await profileRow(id);
        expect(row.street).toBe("10 Changed Street");
        expect(row.city).toBe("Toronto");
        expect(row.verification_status).toBe("pending");
        expect(calls.ownDraftSaves).toHaveLength(0);
        expect(calls.draftSaves).toHaveLength(0);
      }
    );
  });
}

for (const language of ["en", "fr"] as const) {
  base.describe(`a jobseeker makes their own profile in ${language}`, () => {
    base.use({ language, storageState: { cookies: [], origins: [] } });
    base.beforeAll(sweepJobseekers);
    base.afterEach(async () => {
      await sweepJobseekers();
    });

    base(
      "four steps, no pay step; the own draft; the create; then the pending page",
      async ({ page }) => {
        const account = await createJobseekerAccount("own");
        // the app holds a jobseeker on the employment agreement page until it is signed: borrowed (the account goes with the sweep)
        await setAgreementSigned(account.id, true);
        await page.goto("/login");
        await page.locator("#email").fill(account.email);
        await page.locator("#password").fill(PASSWORD);
        await page.locator('form button[type="submit"]').click();
        await page.waitForURL("**/profile/create");
        await expect(page.locator("#firstName")).toBeVisible();
        await page.waitForLoadState("networkidle");
        const calls = watchJobseekerCalls(page);
        // the e-mail and the mobile number are the account's, and cannot be changed
        await expect(page.locator("#email")).toBeDisabled();
        await expect(page.locator("#email")).toHaveValue(account.email);
        await expect(page.locator("#mobile")).toBeDisabled();
        expect(await stepText(page)).toMatchSnapshot([
          "jobseekers",
          `own-step1.${language}.txt`,
        ]);
        await fill(page, "firstName", "R9");
        await fill(page, "lastName", "Journey");
        await fill(page, "dob", "1990-05-05");
        await fill(page, "licenseNumber", "R9-LIC-1");
        await fill(page, "sinNumber", "130692544");
        await nextButton(page).click();
        await stepTwo(page);
        await nextButton(page).click();
        await stepThree(page);
        await nextButton(page).click();
        // the pay step is skipped: the documents come next
        await expect(page.locator("#documentFile-1")).toBeAttached();
        expect(await stepText(page)).toMatchSnapshot([
          "jobseekers",
          `own-step4.${language}.txt`,
        ]);
        // a jobseeker's own form saves its draft through the profile route (one PUT on each Next), not the staff drafts route
        await expect(async () =>
          expect(calls.ownDraftSaves.length).toBe(3)
        ).toPass();
        expect(calls.draftSaves).toHaveLength(0);
        expect(calls.ownDraftSaves.map((r) => r.method())).toEqual([
          "PUT",
          "PUT",
          "PUT",
        ]);
        const last = bodyOf(calls.ownDraftSaves[2]);
        expect(last.currentStep).toBe(3);
        expect(last.email).toBe(account.email);
        expect(last.bio).toBe(BIO);
        await upload(page, 0, "sin.pdf");
        await upload(page, 1, "id.pdf");
        await page.locator('.form-navigation button[type="submit"]').click();
        const create = await answered(calls.creates);
        const body = bodyOf(create);
        documentsOf(body);
        expect({ ...body, documents: undefined }).toEqual({
          ...typed(account.email),
          mobile: "+15555550700",
          ...blank,
          ...address,
          ...qualifications,
          // a jobseeker's own form has no pay step: the form fills in what the server needs
          payRate: "0",
          paymentMethod: "Cheque",
          documents: undefined,
        });
        await page.waitForURL("**/profile-verification-pending");
        const [row] = await savedProfiles();
        expect(row.user_id).toBe(account.id);
        expect(row.created_by_user_id).toBe(account.id);
        expect(row.verification_status).toBe("pending");
        expect(row.pay_rate).toBe("0");
        expect(row.payment_method).toBe("Cheque");
        await expect(page.locator("body")).toContainText(/.+/);
        await page.waitForLoadState("networkidle");
        expect(
          (await page.locator("body").innerText())
            .split("\n")
            .map((l) => l.replace(/\s+/g, " ").trim())
            .filter(Boolean)
            .join("\n") + "\n"
        ).toMatchSnapshot(["jobseekers", `pending-page.${language}.txt`]);
        expect(nextEmail).toBeDefined();
      }
    );
  });
}
