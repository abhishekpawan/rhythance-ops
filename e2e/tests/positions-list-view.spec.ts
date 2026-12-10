// Positions, the list, the drafts list, the view and who may open which screen (R-8, gate), in English and in French.
//   /position-management               the list with its filters and paging, and the delete
//   /position-management/drafts        the drafts of everybody, with filters, and the delete
//   /position-management/view/:id     one position as text (the seeded ones)
//   who may open the screens, role by role (the screens answer by sending the others to the dashboard)
//
// The filters are set through the address (`?title=...`: the list reads them on opening) and one case types into the
// boxes. The paging case adds eight positions of its own (titles "R8 Page ...", removed after) so that, ten to a page,
// there are two pages. The words on the screens come in both languages; what is sent to the server is the same in both.
import { type Page } from "@playwright/test";
import { expect, signIn, test as base } from "../support/fixtures";
import { jobseekers, PASSWORD, staff } from "../support/accounts";
import { STAFF } from "../../server/tests/seed/ids.mjs";
import { screenText } from "../support/screen";
import { tableText } from "../support/ui";
import {
  answered,
  bodyOf,
  CLIENT,
  createDraftThroughServer,
  createPositionThroughServer,
  DRAFT,
  draftRow,
  fillPosition,
  POSITION,
  savedDrafts,
  savedPositions,
  spreadCreatedAt,
  sweepPositions,
  watchPositionCalls,
  WORDS,
} from "../support/position-screens";

base.describe.configure({ mode: "serial" });

const LIST = "/position-management";
const DRAFTS = "/position-management/drafts";

/** The list once the screen is quiet: the loader is gone and the rows (or the "no positions" line) are drawn. */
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

/**
 * Opens the list with its filters set through the address. Opened with the query in the address, the page asks for the
 * whole list first and for the filtered one a moment later, and the whole list's answer comes last (it does the most
 * work), so the table ends unfiltered under a filled search box (inbox 133). The journey opens the list, waits until
 * it is quiet, then puts the query in the address the way the browser's own address change does: one request, one answer.
 */
async function openList(
  page: Page,
  language: string,
  query: string,
  rowsBefore = 5
) {
  await page.goto(LIST);
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  await listTable(page, rowsBefore);
  if (!query) return;
  await page.evaluate((q) => {
    window.history.pushState({}, "", `/position-management${q}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, query);
}

const FILTERS: Array<[string, string, number]> = [
  ["no filter", "", 5],
  ["search finds a title", "?search=Forklift", 1],
  ["search finds a client", "?search=Prairie", 1],
  ["search finds nothing", "?search=nothing-has-this", 0],
  ["position id", "?positionId=NW00", 2],
  ["position number (the seed has none)", "?positionNumber=1", 0],
  ["title", "?title=ware", 1],
  ["client", "?client=quebec", 1],
  ["location by city", "?location=toronto", 2],
  ["location by province", "?location=bc", 1],
  ["employment term", "?employmentTerm=Temporary", 5],
  ["employment type", "?employmentType=Part-time", 1],
  ["category", "?positionCategory=Warehouse", 3],
  ["experience", "?experience=1%20year", 1],
  ["shown on the portal: yes", "?showOnPortal=true", 0],
  ["shown on the portal: no", "?showOnPortal=false", 5],
  ["start date", "?date=2026-09-15", 1],
  ["two filters together", "?positionCategory=Warehouse&client=northwind", 2],
];

for (const language of ["en", "fr"] as const) {
  base.describe(`list in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepPositions);
    base.afterEach(sweepPositions);

    for (const [name, query, rows] of FILTERS) {
      base(`filter: ${name}`, async ({ page }) => {
        await openList(page, language, query);
        expect(await listTable(page, rows)).toMatchSnapshot([
          "positions",
          `list-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${language}.txt`,
        ]);
      });
    }

    base("typing in the boxes and the reset button", async ({ page }) => {
      await page.goto(LIST);
      await listTable(page, 5);
      await page.locator(".search-input").fill("Loader");
      await listTable(page, 1);
      await page.locator(".search-input").fill("");
      await page
        .locator(`input[placeholder="${WORDS[language].searchId}"]`)
        .fill("QL");
      await listTable(page, 1);
      await page.locator("button.reset-filters-btn").click();
      await listTable(page, 5);
    });

    base("two pages: ten to a page", async ({ page }) => {
      const ids: string[] = [];
      for (let i = 1; i <= 8; i++) {
        const made = await createPositionThroughServer(
          `R8 Page ${String(i).padStart(2, "0")}`,
          { positionCode: `R8P${String(i).padStart(3, "0")}` }
        );
        ids.push(made.id);
      }
      // newest first: the eighth made is on top, whatever the local database clock did between the creates
      await spreadCreatedAt("positions", ids);
      await page.goto(LIST);
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      expect(await listTable(page, 10)).toMatchSnapshot([
        "positions",
        `list-page-1.${language}.txt`,
      ]);
      const bar = page.locator(".pagination-controls.bottom");
      await expect(bar).toBeVisible();
      await bar.locator("button.pagination-btn.next").click();
      expect(await listTable(page, 3)).toMatchSnapshot([
        "positions",
        `list-page-2.${language}.txt`,
      ]);
      await page.locator("#pageSize").selectOption("25");
      await listTable(page, 13);
      await expect(page.locator(".pagination-controls.bottom")).toHaveCount(0);
    });

    base(
      "delete a position: cancel keeps it, confirm removes it",
      async ({ page }) => {
        const made = await createPositionThroughServer("R8 Delete Me", {
          positionCode: "R8DEL01",
        });
        const calls = watchPositionCalls(page);
        await openList(page, language, "?title=R8%20Delete", 6);
        await listTable(page, 1);
        await page
          .locator("button.delete-btn, .action-icon-btn.delete-btn")
          .first()
          .click();
        // the page fills the title and the error into the message with nothing (inbox 134): the text is pinned as it is
        const modal = page.locator(".modal-overlay, [role=dialog]").first();
        await expect(modal).toContainText(WORDS[language].deleteModalTitle);
        expect(await screenText(page, ".modal-overlay")).toMatchSnapshot([
          "positions",
          `delete-modal.${language}.txt`,
        ]);
        await page
          .getByRole("button", { name: WORDS[language].cancel })
          .click();
        expect(calls.deletes.length).toBe(0);
        expect((await savedPositions()).length).toBe(1);
        await page
          .locator("button.delete-btn, .action-icon-btn.delete-btn")
          .first()
          .click();
        await page
          .locator(".confirmation-modal .modal-actions button.danger")
          .click();
        const sent = await answered(calls.deletes);
        expect(new URL(sent.url()).pathname).toBe(`/api/positions/${made.id}`);
        await expect(page.locator(".success-message").first()).toContainText(
          WORDS[language].positionDeleted
        );
        expect((await savedPositions()).length).toBe(0);
      }
    );
  });

  base.describe(`edit button in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepPositions);
    base.afterEach(sweepPositions);
    base(
      "the edit button asks first, then opens the form",
      async ({ page }) => {
        await openList(page, language, "?title=ware");
        await listTable(page, 1);
        await page.locator(".action-icon-btn.edit-btn").first().click();
        expect(await screenText(page, ".modal-overlay")).toMatchSnapshot([
          "positions",
          `edit-modal.${language}.txt`,
        ]);
        await page
          .getByRole("button", { name: WORDS[language].cancel })
          .click();
        await expect(page).toHaveURL(/\/position-management\?/);
        await page.locator(".action-icon-btn.edit-btn").first().click();
        await page
          .locator(".confirmation-modal .modal-actions button.primary")
          .click();
        await expect(page).toHaveURL(
          new RegExp(`/position-management/edit/${POSITION.warehouse}$`)
        );
      }
    );
  });

  base.describe(`drafts in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepPositions);
    base.afterEach(sweepPositions);

    base(
      "the drafts of everybody, newest change first, and what the filters keep",
      async ({ page }) => {
        await page.goto(DRAFTS);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        const out: string[] = [];
        out.push("ALL", await draftRows(page, 3));
        const box = (p: string) => page.locator(`input[placeholder="${p}"]`);
        const words = WORDS[language];
        await page.locator(".search-input").fill("cashier");
        out.push("SEARCH cashier", await draftRows(page, 1));
        await page.locator(".search-input").fill("");
        await box(words.searchDraftTitle).fill("forklift");
        out.push("TITLE forklift", await draftRows(page, 1));
        await box(words.searchDraftTitle).fill("");
        await box(words.searchDraftClient).fill("pacific");
        out.push("CLIENT pacific", await draftRows(page, 1));
        await box(words.searchDraftClient).fill("");
        await box(words.searchDraftCreator).fill("manager");
        out.push("MAKER manager", await draftRows(page, 1));
        await box(words.searchDraftCreator).fill("");
        await box(words.searchDraftTitle).fill("zzz");
        out.push("TITLE zzz", await draftRows(page, 0));
        await page.locator("button.reset-filters-btn").click();
        out.push("RESET", await draftRows(page, 3));
        expect(out.join("\n")).toMatchSnapshot([
          "positions",
          `drafts.${language}.txt`,
        ]);
      }
    );

    base(
      "delete a draft of the admin's own: cancel keeps it, confirm removes it",
      async ({ page }) => {
        const made = await createDraftThroughServer({
          title: "R8 Draft Delete",
          client: CLIENT.northwind,
        });
        const calls = watchPositionCalls(page);
        await page.goto(DRAFTS);
        await draftRows(page, 4);
        await page
          .locator(`input[placeholder="${WORDS[language].searchDraftTitle}"]`)
          .fill("R8 Draft");
        await draftRows(page, 1);
        await page.locator(".action-icon-btn.delete-btn").click();
        await page
          .getByRole("button", { name: WORDS[language].cancel })
          .click();
        expect(calls.draftDeletes.length).toBe(0);
        expect((await savedDrafts()).length).toBe(1);
        await page.locator(".action-icon-btn.delete-btn").click();
        await page
          .locator(".confirmation-modal .modal-actions button.danger")
          .click();
        const sent = await answered(calls.draftDeletes);
        expect(new URL(sent.url()).pathname).toBe(
          `/api/positions/draft/${made.id}`
        );
        await draftRows(page, 0);
        expect((await savedDrafts()).length).toBe(0);
      }
    );
  });

  base.describe(`a draft of somebody else, in ${language}`, () => {
    base.use({ language });
    base.afterEach(sweepPositions);
    base(
      "a second write role opens, saves over and deletes the admin's draft: the maker stays (inbox 129)",
      async ({ page }) => {
        // a person of their own, signed in afresh (not the shared admin's state)
        await signIn(page, staff.recruiter_director, true);
        await page.goto(DRAFTS);
        expect(await draftRows(page, 3)).toMatchSnapshot([
          "positions",
          `drafts-as-director.${language}.txt`,
        ]);
        // the admin makes a draft: it is the newest change, so the first row
        const made = await createDraftThroughServer({
          title: "R8 Shared Draft",
          client: CLIENT.northwind,
          description: "R8 made by the admin",
        });
        expect(made.created_by_user_id).toBe(STAFF.admin.id);
        const calls = watchPositionCalls(page);
        await page.goto(DRAFTS);
        await draftRows(page, 4);
        // opens: the draft screen shows what the admin saved (before inbox 129 the 403 signed the person out)
        await page.locator(".action-icon-btn.edit-btn").first().click();
        await expect(page).toHaveURL(
          new RegExp(`/position-management/drafts/edit/${made.id}$`)
        );
        await expect(page.locator("#description")).toHaveValue(
          "R8 made by the admin"
        );
        // saves over it: the draft is the director's last change, the admin stays its maker
        await fillPosition(page, { description: "R8 changed by the director" });
        await page
          .getByRole("button", { name: WORDS[language].saveDraft })
          .click();
        const sent = await answered(calls.draftUpdates);
        expect(new URL(sent.url()).pathname).toBe(
          `/api/positions/draft/${made.id}`
        );
        expect(bodyOf(sent)).toMatchObject({
          title: "R8 Shared Draft",
          description: "R8 changed by the director",
        });
        await expect(async () => {
          const row = await draftRow(made.id);
          expect(row.description).toBe("R8 changed by the director");
          expect(row.created_by_user_id).toBe(STAFF.admin.id);
          expect(row.updated_by_user_id).toBe(STAFF.recruiter_director.id);
        }).toPass({ timeout: 15_000 });
        // deletes it
        await page.goto(DRAFTS);
        await draftRows(page, 4);
        await page.locator(".action-icon-btn.delete-btn").first().click();
        await page
          .locator(".confirmation-modal .modal-actions button.danger")
          .click();
        const removed = await answered(calls.draftDeletes);
        expect(new URL(removed.url()).pathname).toBe(
          `/api/positions/draft/${made.id}`
        );
        await draftRows(page, 3);
        expect(await draftRow(made.id)).toBeNull();
      }
    );
  });

  base.describe(`view in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    const seeded = {
      warehouse: "Warehouse Associate, three assigned",
      forklift: "Forklift Operator, overtime, no end date",
      driver: "Driver Helper, premium rate, Quebec",
      loader: "Loader, Vancouver, no end date",
      lineCook: "Line Cook Helper, ended",
      training: "the subcategory one",
    } as const;
    for (const [key, name] of Object.entries(seeded)) {
      base(`${name} as text`, async ({ page }) => {
        await page.goto(
          `/position-management/view/${POSITION[key as keyof typeof POSITION]}`
        );
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        // the position, then the jobseekers assigned to it (a second request)
        await expect(page.locator(".client-main")).toBeVisible();
        await expect(page.locator(".loading-jobseekers")).toHaveCount(0);
        await expect(page.locator(".skeleton-text")).toHaveCount(0);
        expect(
          await screenText(page, ".client-view-container")
        ).toMatchSnapshot(["positions", `view-${key}.${language}.txt`]);
      });
    }
    base("a position nobody has", async ({ page }) => {
      await page.goto(
        "/position-management/view/00000000-0000-4000-8000-0000000000ee"
      );
      await expect(
        page.locator(".client-view-container .error-container")
      ).toBeVisible();
      expect(await screenText(page, ".client-view-container")).toMatchSnapshot([
        "positions",
        `view-nobody.${language}.txt`,
      ]);
    });
  });
}

// ---- who may open which screen ---------------------------------------------------------------------------------------

const SCREENS = [
  ["list", LIST],
  ["view", `/position-management/view/${POSITION.warehouse}`],
  ["create", "/position-management/create"],
  ["create subcategory", "/position-management/create-subcategory"],
  ["edit", `/position-management/edit/${POSITION.warehouse}`],
  ["drafts", DRAFTS],
  [
    "draft edit",
    "/position-management/drafts/edit/00000000-0000-4000-8000-0000000000ee",
  ],
  ["matching", "/position-matching"],
] as const;

for (const language of ["en", "fr"] as const) {
  base.describe(`who may open the position screens, in ${language}`, () => {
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
            "positions",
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
          "positions",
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
        "positions",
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
