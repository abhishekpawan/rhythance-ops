// Consent, the staff screens that read and resend, in English and in French (R-7, gate):
//   /consent-dashboard                 the list of documents: filters, paging, opening one
//   /consent-dashboard/:documentId     one document and its records: filters, selecting and resending
//   who may open which screen, role by role
//
// The list and the detail read the seed (four documents, seven records); the paging case adds twelve documents of its
// own (names "R7 Page ...", removed after), and the resend works on a document of its own so the seeded "sent" dates
// stay as they are. What the resend sends is written here by hand and compared with the request the browser made. The
// list's own words are partly English in French ("Client", "Jobseeker", the page title: R7b), the rows are read as text.
import { type Page } from "@playwright/test";
import { expect, signIn, test as base } from "../support/fixtures";
import { jobseekers, PASSWORD, staff } from "../support/accounts";
import { screenText } from "../support/screen";
import { tableText } from "../support/ui";
import {
  answered,
  bodyOf,
  CONSENT,
  insertDocument,
  insertRecord,
  PEOPLE,
  rows,
  sweepConsent,
  watchConsentCalls,
} from "../support/consent-screens";

base.describe.configure({ mode: "serial" });

const LIST = "/consent-dashboard";

/** The list once the screen is quiet: the loader is gone and the rows (or the empty line) are drawn. */
async function listText(page: Page, rows: number) {
  if (rows === 0) {
    await expect(page.locator(".common-table .empty-state")).toBeVisible();
  } else {
    await expect(
      page.locator(".common-table tbody tr:not(.skeleton-row)")
    ).toHaveCount(rows);
  }
  await expect(page.locator(".skeleton-row")).toHaveCount(0);
  const line = await page
    .locator(".pagination-controls.top .pagination-text")
    .innerText();
  return `${line.replace(/\s+/g, " ").trim()}\n${await tableText(page)}`;
}

/** The detail once it is quiet: the document card and the table of records. */
async function detailText(page: Page, rows: number) {
  await expect(page.locator(".modern-doc-title")).toBeVisible();
  if (rows === 0) {
    await expect(page.locator(".common-table .empty-state")).toBeVisible();
  } else {
    await expect(
      page.locator(".common-table tbody tr:not(.skeleton-row)")
    ).toHaveCount(rows);
  }
  await expect(page.locator(".skeleton-row")).toHaveCount(0);
  const card = await screenText(page, ".modern-document-card");
  const line = await page
    .locator(".pagination-controls.top .pagination-text")
    .innerText();
  return `${card}${line.replace(/\s+/g, " ").trim()}\n${await tableText(page, { dropFirstColumn: true })}`;
}

const FILTERS: Array<[string, (page: Page) => Promise<unknown>, number]> = [
  ["no filter", async () => undefined, 4],
  [
    "search by a file name",
    async (p) => p.locator(".search-input").fill("autofill"),
    1,
  ],
  [
    "search by who uploaded",
    async (p) => p.locator(".search-input").fill("recruiter@example"),
    2,
  ],
  [
    "search finds nothing",
    async (p) => p.locator(".search-input").fill("nothing-has-this"),
    0,
  ],
  [
    "file name column",
    async (p) => p.locator("input.column-search-input").first().fill("client"),
    1,
  ],
  [
    "recipient type: client",
    async (p) =>
      p.locator("select.column-filter-select").first().selectOption("client"),
    1,
  ],
  [
    "recipient type: jobseeker",
    async (p) =>
      p
        .locator("select.column-filter-select")
        .first()
        .selectOption("jobseeker_profile"),
    3,
  ],
  [
    "status: inactive",
    async (p) =>
      p.locator("select.column-filter-select").nth(1).selectOption("inactive"),
    1,
  ],
  [
    "status: active",
    async (p) =>
      p.locator("select.column-filter-select").nth(1).selectOption("active"),
    3,
  ],
  [
    "created on a day",
    async (p) => p.locator("input.date-picker-input").fill("2026-10-05"),
    1,
  ],
];

for (const language of ["en", "fr"] as const) {
  base.describe(`list in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepConsent);
    base.afterEach(sweepConsent);

    for (const [name, act, count] of FILTERS) {
      base(`filter: ${name}`, async ({ page }) => {
        await page.goto(LIST);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await listText(page, 4);
        await act(page);
        expect(await listText(page, count)).toMatchSnapshot([
          "consent",
          `list-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${language}.txt`,
        ]);
      });
    }

    base("the page title is in the page language", async ({ page }) => {
      await page.goto(LIST);
      await expect(page.locator(".page-title")).toHaveText(
        language === "fr" ? "Gestion du consentement" : "Consent Management"
      );
    });

    base("the reset button", async ({ page }) => {
      await page.goto(LIST);
      await listText(page, 4);
      await page.locator(".search-input").fill("autofill");
      await listText(page, 1);
      await page.locator("button.reset-filters-btn").click();
      await listText(page, 4);
    });

    base("a row opens the document", async ({ page }) => {
      await page.goto(LIST);
      await listText(page, 4);
      await page
        .locator(".common-table tbody tr", { hasText: "client-terms" })
        .click();
      await page.waitForURL(
        `**/consent-dashboard/${CONSENT.documents.clientTerms}`
      );
    });

    base(
      "sixteen documents, ten to a page: the count line says 16, page 2 holds the other six, a filter sends the list back to page 1 (inbox 105)",
      async ({ page }) => {
        for (let i = 1; i <= 12; i++) {
          await insertDocument({
            file_name: `R7 Page ${String(i).padStart(2, "0")}.pdf`,
            created_at: `2026-11-${String(i).padStart(2, "0")}T12:00:00Z`,
          });
        }
        await page.goto(LIST);
        await expect(
          page.locator(".common-table tbody tr:not(.skeleton-row)")
        ).toHaveCount(16);
        await page.locator("#pageSize").selectOption("10");
        await expect(
          page.locator(".common-table tbody tr:not(.skeleton-row)")
        ).toHaveCount(10);
        const text = await listText(page, 10);
        // the page draws its page buttons when the server says there is more than one page: it counts the pages of
        // everything the filters match, so the buttons are there (R-7b step 1, inbox 105)
        const buttons = await page.locator(".pagination-btn").count();
        expect(`${text}PAGE BUTTONS: ${buttons}\n`).toMatchSnapshot([
          "consent",
          `list-paging-ten.${language}.txt`,
        ]);
        // a page number moves the list (before R-7b step 1b the list's reset-to-first-page effect also depended on the
        // page, so the page bounced back to 1 at once)
        await page.locator(".page-number-btn", { hasText: /^2$/ }).click();
        await expect(page.locator(".page-number-btn.active")).toHaveText("2");
        expect(await listText(page, 6)).toMatchSnapshot([
          "consent",
          `list-paging-ten-page-2.${language}.txt`,
        ]);
        // a filter changed on page 2 still sends the list back to page 1 (what that effect is for): twelve documents
        // match the file name, so page 1 holds ten of them
        await page.locator("input.column-search-input").first().fill("R7 Page");
        await expect(page.locator(".page-number-btn.active")).toHaveText("1");
        await expect(
          page.locator(".common-table tbody tr:not(.skeleton-row)")
        ).toHaveCount(10);
      }
    );
  });
}

// ---- one document ------------------------------------------------------------------------------------------------------

const DOCUMENTS: Array<[string, string, number]> = [
  ["jobseekers, one signed", CONSENT.documents.testConsent, 2],
  ["a client", CONSENT.documents.clientTerms, 1],
  ["auto-fill with its template", CONSENT.documents.autofill, 3],
  ["inactive", CONSENT.documents.retired, 1],
];

for (const language of ["en", "fr"] as const) {
  base.describe(`detail in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepConsent);
    base.afterEach(sweepConsent);

    for (const [name, id, count] of DOCUMENTS) {
      base(`document: ${name}`, async ({ page }) => {
        await page.goto(`${LIST}/${id}`);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        expect(await detailText(page, count)).toMatchSnapshot([
          "consent",
          `detail-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${language}.txt`,
        ]);
      });
    }

    base("filters of the records: status, type and name", async ({ page }) => {
      await page.goto(`${LIST}/${CONSENT.documents.autofill}`);
      await detailText(page, 3);
      await page
        .locator("select.column-filter-select")
        .nth(1)
        .selectOption("pending");
      expect(await detailText(page, 1)).toMatchSnapshot([
        "consent",
        `detail-status-pending.${language}.txt`,
      ]);
      await page.locator("select.column-filter-select").nth(1).selectOption("");
      // the name filter looks at the name typed when signing, so a person who has not signed cannot be found by name
      await Promise.all([
        page.waitForResponse(
          (r) =>
            r.url().includes("/api/consent/records/") &&
            r.url().includes("nameFilter=hana")
        ),
        page.locator("input.column-search-input").fill("hana"),
      ]);
      expect(await detailText(page, 0)).toMatchSnapshot([
        "consent",
        `detail-name-filter-unsigned-person.${language}.txt`,
      ]);
    });

    base(
      "select the records and resend: the ids sent, the dates moved",
      async ({ page }) => {
        const doc = await insertDocument({
          file_name: "R7 Journey resend.pdf",
        });
        const a = await insertRecord(doc.id, {
          consentable_id: PEOPLE.sin,
          sent_at: "2026-10-20T10:00:00Z",
        });
        const b = await insertRecord(doc.id, {
          consentable_id: PEOPLE.cash,
          sent_at: "2026-10-20T10:00:00Z",
        });
        const calls = watchConsentCalls(page);
        await page.goto(`${LIST}/${doc.id}`);
        await detailText(page, 2);
        // the button names how many are chosen; nothing is chosen at first
        await page.locator("thead .checkbox-input").check();
        await page.locator(".common-header button.button.primary").click();
        await page
          .locator(".confirmation-modal .modal-actions button")
          .nth(1)
          .click();
        const sent = await answered(calls.resends);
        const body = bodyOf(sent) as { recordIds: string[] };
        expect([...body.recordIds].sort()).toEqual([a.id, b.id].sort());
        expect(Object.keys(body)).toEqual(["recordIds"]);
        const after = await rows(
          "consent_records",
          `document_id=eq.${doc.id}&select=id,sent_at`
        );
        for (const r of after)
          expect(new Date(r.sent_at).getTime(), r.id).toBeGreaterThan(
            new Date("2026-10-21T00:00:00Z").getTime()
          );
      }
    );
  });
}

// ---- who may open which screen -----------------------------------------------------------------------------------------

const SCREENS = [
  ["list", LIST],
  ["detail", `${LIST}/${CONSENT.documents.testConsent}`],
  ["new request", `${LIST}/new`],
  ["templates", `${LIST}/templates`],
] as const;

/** Where each screen leaves the person (the path they end on after the page has settled), and whether the list offers a new request. */
async function landings(page: Page, language: string) {
  const out: string[] = [];
  for (const [name, path] of SCREENS) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await page.waitForLoadState("networkidle");
    let line = `${name}: ${path.replace(/[0-9a-f-]{36}/, "<id>")} -> ${new URL(page.url()).pathname.replace(/[0-9a-f-]{36}/, "<id>")}`;
    if (name === "list" && new URL(page.url()).pathname === LIST) {
      await expect(
        page.locator(".common-table tbody tr:not(.skeleton-row)").first()
      ).toBeVisible();
      line += ` (new request buttons: ${await page.locator(".common-header .button.primary").count()})`;
    }
    out.push(line);
  }
  return out;
}

base.describe("who may open the consent screens", () => {
  base.use({ language: "en" });
  for (const role of [
    "admin",
    "recruiter",
    "bookkeeper",
    "accountant_manager",
    "sales",
    "superadmin",
  ]) {
    base.describe(`${role}`, () => {
      base.use({ storageState: `.auth/${role}.json` });
      base(`opens`, async ({ page }) => {
        const where = await landings(page, "en");
        expect(where.join("\n") + "\n").toMatchSnapshot([
          "consent",
          `who-${role}.txt`,
        ]);
      });
    });
  }
  for (const key of ["recruiter_manager", "recruiter_director"] as const) {
    base(`${key}`, async ({ page }) => {
      await signIn(page, staff[key], true);
      const where = await landings(page, "en");
      expect(where.join("\n") + "\n").toMatchSnapshot([
        "consent",
        `who-${key}.txt`,
      ]);
    });
  }
  base("jobseeker", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#email").fill(jobseekers.sin.email);
    await page.locator("#password").fill(PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL("**/onboarding-consent");
    const where = await landings(page, "en");
    expect(where.join("\n") + "\n").toMatchSnapshot([
      "consent",
      "who-jobseeker.txt",
    ]);
  });
});
