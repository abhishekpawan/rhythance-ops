// Clients, the list, the drafts list, the view and who may open which screen (R-6, gate), in English and in French.
//   /client-management               the list with its filters and paging, and the delete
//   /client-management/drafts        the drafts of everybody, with filters, and the delete
//   /client-management/view/:id      one client as text (the four seeded ones)
//   who may open the screens, role by role (the screens answer by sending the others to the dashboard)
//   a draft one person made, opened, changed and deleted by another (drafts are shared, inbox 94, R-6b)
//
// The filters are set through the address (`?companyName=...`: the list reads them on opening) and one case types into
// the boxes. The paging case adds eight clients of its own (names "R6 Page ...", removed after) so that, ten to a page,
// there are two pages. The screens are English only (inbox 44): the French run records the same lines with the frame
// around them in French, and changes on purpose when the words are translated.
import { type Page } from "@playwright/test";
import { expect, signIn, test as base } from "../support/fixtures";
import { jobseekers, PASSWORD, staff } from "../support/accounts";
import { STAFF } from "../../server/tests/seed/ids.mjs";
import { screenText } from "../support/screen";
import { tableText } from "../support/ui";
import {
  CLIENT,
  answered,
  createClientThroughServer,
  createDraftThroughServer,
  patchClientRow,
  savedClients,
  savedDrafts,
  spreadCreatedAt,
  sweepClients,
  watchClientCalls,
} from "../support/client-screens";

base.describe.configure({ mode: "serial" });

const LIST = "/client-management";
const DRAFTS = "/client-management/drafts";

/** The list once the screen is quiet: the loader is gone and the rows (or the "no clients" line) are drawn. */
async function listTable(page: Page, rows: number) {
  if (rows === 0) {
    await expect(page.locator(".common-table .empty-state")).toBeVisible();
  } else {
    const real = page.locator(".common-table tbody tr:not(.skeleton-row)");
    await expect(real).toHaveCount(rows);
    await expect(real.first().locator("td").nth(1)).not.toHaveText(/^\s*$/);
  }
  await expect(page.locator(".skeleton-row")).toHaveCount(0);
  return tableText(page);
}

/** The first `n` cells of each row of the drafts list (the date cells hold the moment the row was made). */
async function draftRows(page: Page, rows: number) {
  if (rows === 0) {
    await expect(page.locator(".common-table .empty-state")).toBeVisible();
  } else {
    await expect(
      page.locator(".common-table tbody tr:not(.skeleton-row)")
    ).toHaveCount(rows);
  }
  await expect(page.locator(".skeleton-row")).toHaveCount(0);
  const lines = await page
    .locator(".common-table tbody tr")
    .evaluateAll((all) =>
      all.map((tr) =>
        Array.from(tr.querySelectorAll("td"))
          .slice(0, 4)
          .map((td) =>
            (td as HTMLElement).innerText.replace(/\s+/g, " ").trim()
          )
          .join(" | ")
      )
    );
  return lines.join("\n") + "\n";
}

const FILTERS: Array<[string, string, number]> = [
  ["no filter", "", 4],
  ["search finds a client name", "?searchTerm=Quebec", 1],
  ["search finds a contact", "?searchTerm=Pat%20Prairie", 1],
  ["search finds nothing", "?searchTerm=nothing-has-this", 0],
  ["company name", "?companyName=Test", 4],
  ["short code", "?shortCode=PW", 1],
  ["contact", "?contact=nora", 1],
  ["email", "?email=quentin", 1],
  ["mobile", "?mobile=0124", 1],
  ["payment method", "?paymentMethod=cheque", 2],
  ["payment cycle", "?paymentCycle=biweekly", 1],
  ["two filters together", "?paymentMethod=cheque&paymentCycle=weekly", 2],
];

// The words the checks below read, by language (the screens are English only until the French step)
const WORDS = {
  en: { yes: "Yes", no: "No" },
  fr: { yes: "Yes", no: "No" },
};

for (const language of ["en", "fr"] as const) {
  base.describe(`list in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepClients);
    base.afterEach(sweepClients);

    for (const [name, query, rows] of FILTERS) {
      base(`filter: ${name}`, async ({ page }) => {
        await page.goto(`${LIST}${query}`);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        expect(await listTable(page, rows)).toMatchSnapshot([
          "clients",
          `list-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${language}.txt`,
        ]);
      });
    }

    base("typing in the boxes and the reset button", async ({ page }) => {
      await page.goto(LIST);
      await listTable(page, 4);
      await page.locator(".search-input").fill("Prairie");
      await listTable(page, 1);
      await page.locator(".search-input").fill("");
      await page.locator('input[placeholder="Search code..."]').fill("NW");
      await listTable(page, 1);
      await page.locator("button.reset-filters-btn").click();
      await listTable(page, 4);
    });

    base("two pages: ten to a page", async ({ page }) => {
      const ids: string[] = [];
      for (let i = 1; i <= 8; i++) {
        const made = await createClientThroughServer({
          companyName: `R6 Page ${String(i).padStart(2, "0")}`,
          billingName: "R6 Page Billing",
          contactPersonName1: "Pia Page",
          emailAddress1: "pia.page@example.test",
          mobile1: "+15555550301",
          streetAddress1: "1 Page Street",
          city1: "Toronto",
          province1: "ON",
          postalCode1: "M5V 0A1",
          currency: "CAD",
          invoiceLanguage: "English",
          workProvince: "ON",
          preferredPaymentMethod: "Cheque",
          terms: "Net 30",
          payCycle: "1 Week Hold - Weekly Pay",
          creditLimit: "1000",
        });
        ids.push(made.id);
      }
      // newest first: the eighth made is on top, whatever the local database clock did between the creates
      await spreadCreatedAt("clients", ids);
      await page.goto(LIST);
      await expect(page.locator(".common-table tbody tr")).toHaveCount(12);
      await page.locator("#pageSize").selectOption("10");
      expect(await listTable(page, 10)).toMatchSnapshot([
        "clients",
        `list-page-1.${language}.txt`,
      ]);
      const bar = page.locator(".pagination-controls.bottom");
      await expect(bar).toBeVisible();
      await bar.locator("button.pagination-btn.next").click();
      expect(await listTable(page, 2)).toMatchSnapshot([
        "clients",
        `list-page-2.${language}.txt`,
      ]);
      await page.locator("#pageSize").selectOption("25");
      await listTable(page, 12);
      await expect(page.locator(".pagination-controls.bottom")).toHaveCount(0);
    });

    base(
      "delete a client: cancel keeps it, confirm removes it",
      async ({ page }) => {
        const made = await createClientThroughServer({
          companyName: "R6 Delete Me",
          billingName: "R6 Delete Me Billing",
          contactPersonName1: "Dee Lete",
          emailAddress1: "dee.lete@example.test",
          mobile1: "+15555550302",
          streetAddress1: "2 Delete Street",
          city1: "Toronto",
          province1: "ON",
          postalCode1: "M5V 0A2",
          currency: "CAD",
          invoiceLanguage: "English",
          workProvince: "ON",
          preferredPaymentMethod: "Cheque",
          terms: "Net 30",
          payCycle: "1 Week Hold - Weekly Pay",
          creditLimit: "1000",
        });
        const calls = watchClientCalls(page);
        await page.goto(`${LIST}?companyName=R6%20Delete`);
        await listTable(page, 1);
        await page.getByRole("button", { name: "Delete client" }).click();
        const modal = page.locator(".modal-overlay, [role=dialog]").first();
        await expect(modal).toContainText('delete the client "R6 Delete Me"');
        await page.getByRole("button", { name: "Cancel" }).click();
        expect(calls.deletes.length).toBe(0);
        expect((await savedClients()).length).toBe(1);
        await page.getByRole("button", { name: "Delete client" }).click();
        await page
          .getByRole("button", { name: "Delete Client", exact: true })
          .click();
        const sent = await answered(calls.deletes);
        expect(new URL(sent.url()).pathname).toBe(`/api/clients/${made.id}`);
        await expect(page.locator(".success-message").first()).toContainText(
          'Client "R6 Delete Me" deleted successfully.'
        );
        expect((await savedClients()).length).toBe(0);
      }
    );
  });

  base.describe(`drafts in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepClients);
    base.afterEach(sweepClients);

    const three = async () => {
      const made = [];
      for (const [name, code, list, contact] of [
        ["R6 Draft Alpha", "DA", "Northwind", "Ann Alpha"],
        ["R6 Draft Beta", "DB", "", "Ben Beta"],
        ["R6 Draft Gamma", "DG", "Prairie", "Gus Gamma"],
      ])
        made.push(
          await createDraftThroughServer({
            companyName: name,
            shortCode: code,
            listName: list,
            contactPersonName1: contact,
          })
        );
      await spreadCreatedAt(
        "client_drafts",
        made.map((d) => d.id)
      );
      return made;
    };

    base(
      "the drafts, newest first, and what the filters keep",
      async ({ page }) => {
        await three();
        await page.goto(DRAFTS);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        const out: string[] = [];
        out.push("ALL", await draftRows(page, 3));
        const box = (p: string) => page.locator(`input[placeholder="${p}"]`);
        await page.locator(".search-input").fill("gamma");
        out.push("SEARCH gamma", await draftRows(page, 1));
        await page.locator(".search-input").fill("");
        await box("Search company name...").fill("Beta");
        out.push("COMPANY Beta", await draftRows(page, 1));
        await box("Search company name...").fill("");
        await box("Search short code...").fill("DA");
        out.push("CODE DA", await draftRows(page, 1));
        await box("Search short code...").fill("");
        await box("Search list name...").fill("prairie");
        out.push("LIST prairie", await draftRows(page, 1));
        await box("Search list name...").fill("");
        await box("Search contact person...").fill("zzz");
        out.push("CONTACT zzz", await draftRows(page, 0));
        await page.locator("button.reset-filters-btn").click();
        out.push("RESET", await draftRows(page, 3));
        expect(out.join("\n")).toMatchSnapshot([
          "clients",
          `drafts.${language}.txt`,
        ]);
      }
    );

    base(
      "delete a draft: cancel keeps it, confirm removes it",
      async ({ page }) => {
        const [first] = await three();
        const calls = watchClientCalls(page);
        await page.goto(DRAFTS);
        await draftRows(page, 3);
        await page
          .locator("input[placeholder='Search company name...']")
          .fill("Alpha");
        await draftRows(page, 1);
        await page.getByRole("button", { name: "Delete draft" }).click();
        await expect(page.locator("body")).toContainText(
          'for "R6 Draft Alpha"'
        );
        await page.getByRole("button", { name: "Cancel" }).click();
        expect(calls.draftDeletes.length).toBe(0);
        expect((await savedDrafts()).length).toBe(3);
        await page.getByRole("button", { name: "Delete draft" }).click();
        await page
          .getByRole("button", { name: "Delete Draft", exact: true })
          .click();
        const sent = await answered(calls.draftDeletes);
        expect(new URL(sent.url()).pathname).toBe(
          `/api/clients/draft/${first.id}`
        );
        await draftRows(page, 0); // the only row on the screen (filtered to Alpha) is gone
        expect((await savedDrafts()).length).toBe(2);
      }
    );
  });

  base.describe(`view in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    const seeded = {
      northwind: "Ontario, CAD",
      quebec: "Quebec, CAD",
      pacific: "British Columbia, CAD",
      prairie: "Alberta, USD, inactive",
    } as const;
    for (const [key, name] of Object.entries(seeded)) {
      base(`${name} as text`, async ({ page }) => {
        await page.goto(
          `/client-management/view/${CLIENT[key as keyof typeof CLIENT]}`
        );
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await expect(page.locator(".client-main")).toBeVisible();
        await expect(page.locator(".skeleton-text")).toHaveCount(0);
        expect(
          await screenText(page, ".client-view-container")
        ).toMatchSnapshot(["clients", `view-${key}.${language}.txt`]);
      });
    }
    base.describe("copy flags (inbox 98)", () => {
      base.afterEach(sweepClients);
      base(
        "a client with copy flags on shows them, one with them off shows them off",
        async ({ page }) => {
          const made = await createClientThroughServer({
            companyName: "R6 Flags View",
            billingName: "R6 Flags View Billing",
            website: "https://example.test/?a=1&b=2",
            contactPersonName1: "Flo Flag",
            emailAddress1: "flo.flag@example.test",
            mobile1: "+15555550303",
            contactPersonName2: "Gil Second",
            emailAddress2: "gil.second@example.test",
            invoiceCC2: true,
            contactPersonName3: "Hal Third",
            emailAddress3: "hal.third@example.test",
            invoiceCC3: false,
            dispatchDeptEmail: "dispatch@example.test",
            invoiceCCDispatch: true,
            accountsDeptEmail: "accounts@example.test",
            invoiceCCAccounts: false,
            streetAddress1: "3 Flag Street",
            city1: "Toronto",
            province1: "ON",
            postalCode1: "M5V 0A3",
            currency: "CAD",
            invoiceLanguage: "English",
            workProvince: "ON",
            preferredPaymentMethod: "Cheque",
            terms: "Net 30",
            payCycle: "1 Week Hold - Weekly Pay",
            creditLimit: "1000",
          });
          // a website stored with its "&" as an HTML entity (what older saves left) is shown and edited decoded
          await patchClientRow(made.id, {
            website: "https://example.test/?a=1&amp;b=2",
          });
          await page.goto(`/client-management/view/${made.id}`);
          await expect(page.locator(".client-main")).toBeVisible();
          await expect(page.locator(".skeleton-text")).toHaveCount(0);
          // the website is shown decoded
          await expect(page.locator(".detail-value a")).toHaveText(
            "https://example.test/?a=1&b=2"
          );
          // the value of the "CC ..." line of a card: second contact, third contact, then dispatch and accounts
          const line = (card: string, n: number, index: number) =>
            page
              .locator(card)
              .nth(n)
              .locator(".detail-item")
              .nth(index)
              .locator(".detail-value");
          await expect(line(".contact-section", 1, 3)).toHaveText(
            WORDS[language].yes
          );
          await expect(line(".contact-section", 2, 3)).toHaveText(
            WORDS[language].no
          );
          await expect(line(".department-section", 0, 1)).toHaveText(
            WORDS[language].yes
          );
          await expect(line(".department-section", 0, 3)).toHaveText(
            WORDS[language].no
          );
          // and the edit form holds it decoded too
          await page.goto(`/client-management/edit/${made.id}`);
          await expect(page.locator("#website")).toHaveValue(
            "https://example.test/?a=1&b=2"
          );
        }
      );
    });
    base("a client nobody has", async ({ page }) => {
      await page.goto(
        "/client-management/view/00000000-0000-4000-8000-0000000000ee"
      );
      // the screen's own error state (the skeleton is gone before the answer is drawn, so wait for the message itself)
      await expect(
        page.locator(".client-view-container .error-container")
      ).toBeVisible();
      expect(await screenText(page, ".client-view-container")).toMatchSnapshot([
        "clients",
        `view-nobody.${language}.txt`,
      ]);
    });
  });
}

// ---- drafts are shared (inbox 94) ------------------------------------------------------------------------------------

// The words of the save button of the form, by language (the screens are English only until the French step)
const SAVE_DRAFT = { en: /Save Draft/, fr: /Save Draft/ };

for (const language of ["en", "fr"] as const) {
  base.describe(`a draft is shared, in ${language}`, () => {
    base.use({ language });
    base.afterEach(sweepClients);

    base(
      "a second writer opens, changes and deletes a draft the admin made",
      async ({ page }) => {
        const made = await createDraftThroughServer({
          companyName: "R6 Shared Draft",
          shortCode: "SD",
          contactPersonName1: "Sam Shared",
        });
        expect(made.createdByUserId).toBe(STAFF.admin.id);
        await signIn(page, staff.recruiter_manager, true);
        const calls = watchClientCalls(page);
        // the list shows the draft of somebody else and the screen of the draft opens with what was saved
        await page.goto(DRAFTS);
        await draftRows(page, 1);
        await page.locator(".action-icon-btn.edit-btn").click();
        await expect(page).toHaveURL(new RegExp(`/drafts/edit/${made.id}`));
        await expect(page.locator("#companyName")).toHaveValue(
          "R6 Shared Draft"
        );
        await expect(page.locator("#contactPersonName1")).toHaveValue(
          "Sam Shared"
        );
        // changing it saves it under the same id; the maker stays, the changer is the person who saved
        await page.locator("#city1").fill("Ottawa");
        await page.getByRole("button", { name: SAVE_DRAFT[language] }).click();
        const sent = await answered(calls.draftUpdates);
        expect(new URL(sent.url()).pathname).toBe(
          `/api/clients/draft/${made.id}`
        );
        const [row] = await savedDrafts();
        expect(row).toMatchObject({
          id: made.id,
          city1: "Ottawa",
          created_by_user_id: STAFF.admin.id,
          updated_by_user_id: STAFF.recruiter_manager.id,
        });
        // and deletes it from the list
        await page.goto(DRAFTS);
        await draftRows(page, 1);
        await page.locator(".action-icon-btn.delete-btn").click();
        await page
          .locator(".confirmation-modal .modal-actions button.danger")
          .click();
        const deleted = await answered(calls.draftDeletes);
        expect(new URL(deleted.url()).pathname).toBe(
          `/api/clients/draft/${made.id}`
        );
        await draftRows(page, 0);
        expect((await savedDrafts()).length).toBe(0);
      }
    );
  });
}

// ---- who may open which screen ---------------------------------------------------------------------------------------

const SCREENS = [
  ["list", LIST],
  ["view", `/client-management/view/${CLIENT.northwind}`],
  ["create", "/client-management/create"],
  ["edit", `/client-management/edit/${CLIENT.northwind}`],
  ["drafts", DRAFTS],
  [
    "draft edit",
    "/client-management/drafts/edit/00000000-0000-4000-8000-0000000000ee",
  ],
] as const;

for (const language of ["en", "fr"] as const) {
  base.describe(`who may open the client screens, in ${language}`, () => {
    base.use({ language });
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
          const where = await landings(page, language);
          expect(where.join("\n") + "\n").toMatchSnapshot([
            "clients",
            `who-${role}.txt`,
          ]);
        });
      });
    }
    for (const key of ["recruiter_manager", "recruiter_director"] as const) {
      base(`${key}`, async ({ page }) => {
        await signIn(page, staff[key], true);
        const where = await landings(page, language);
        expect(where.join("\n") + "\n").toMatchSnapshot([
          "clients",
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
      const where = await landings(page, language);
      expect(where.join("\n") + "\n").toMatchSnapshot([
        "clients",
        "who-jobseeker.txt",
      ]);
    });
  });
}

/** Where each screen leaves the person (the path they end on after the page has settled), and whether the list offers delete. */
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
      line += ` (delete buttons: ${await page.locator(".delete-btn").count()})`;
    }
    out.push(line);
  }
  return out;
}
