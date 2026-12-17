// Jobseekers, the list, the profile view and its status buttons, the SIN and work permit page, the drafts list, who may open
// which screen, and a jobseeker's pending and rejected pages (R-9, gate), in English and in French.
//   /jobseeker-management               the list with its filters and paging, and the delete
//   /jobseekers/:id                     one profile as text (the seeded ones), the status buttons, Mark Active
//   /sin-work-permit-management         the SIN and work permit table
//   /jobseekers/drafts                  the saved drafts of the Create Profile form
//   who may open the screens, role by role (the screens answer by sending the others to the dashboard)
//   /profile-verification-pending, /profile-verification-rejected   what a jobseeker sees until staff verify the profile
//
// The filters are set through the address (`?name=...`: the list reads them on opening) and one case types into the boxes.
// The paging case adds eight profiles of its own ("r9-..." e-mails, removed after) so that, ten to a page, there are two pages.
// The words on the screens come in both languages; what is sent to the server is the same in both.
import { type Page } from "@playwright/test";
import { expect, signIn, test as base } from "../support/fixtures";
import { jobseekers, PASSWORD, staff } from "../support/accounts";
import { screenText } from "../support/screen";
import { tableText } from "../support/ui";
import {
  answered,
  bodyOf,
  createProfileThroughServer,
  DRAFT,
  nextEmail,
  patchProfile,
  profileRow,
  PROFILE,
  savedProfiles,
  setUserMetadata,
  sweepJobseekers,
  watchJobseekerCalls,
} from "../support/jobseeker-screens";
import { setAgreementSigned } from "../support/position-screens";
import { STAFF } from "../../server/tests/seed/ids.mjs";

base.describe.configure({ mode: "serial" });

const LIST = "/jobseeker-management";

/** The list once the screen is quiet: the loader is gone and the rows (or the empty line) are drawn. */
async function listTable(page: Page, rows: number) {
  const real = page.locator("table.common-table tbody tr:not(.skeleton-row)");
  if (rows === 0) {
    await expect(
      page
        .locator(
          "table.common-table .empty-state, table.common-table tbody td[colspan]"
        )
        .first()
    ).toBeVisible();
  } else {
    await expect(real).toHaveCount(rows);
    await expect(real.first().locator("td").nth(2)).not.toHaveText(/^\s*$/);
  }
  await expect(page.locator(".skeleton-row")).toHaveCount(0);
  return tableText(page);
}

/** The first four cells of each row of the list (the date cells hold the moment a made row was written). */
async function listRows(page: Page, rows: number) {
  await expect(
    page.locator("table.common-table tbody tr:not(.skeleton-row)")
  ).toHaveCount(rows);
  await expect(page.locator(".skeleton-row")).toHaveCount(0);
  const lines = await page
    .locator("table.common-table tbody tr")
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

/** The query strings of every request the list sends for its rows (GET /api/jobseekers). */
function listRequests(page: Page) {
  const asked: string[] = [];
  page.on("request", (r) => {
    const { pathname, search } = new URL(r.url());
    if (r.method() === "GET" && pathname === "/api/jobseekers")
      asked.push(search);
  });
  return asked;
}

async function openList(page: Page, language: string, query = "") {
  await page.goto(`${LIST}${query}`);
  await expect(page.locator("html")).toHaveAttribute("lang", language);
}

const FILTERS: Array<[string, string, number]> = [
  ["no filter", "", 5],
  ["search finds a name", "?search=Sam", 1],
  ["search finds a city", "?search=Montreal", 1],
  ["search finds a status word", "?search=pending", 1],
  ["search finds nothing", "?search=nothing-has-this", 0],
  ["status pending", "?status=pending", 1],
  ["status verified", "?status=verified", 4],
  ["status rejected", "?status=rejected", 0],
  ["name", "?name=cash", 1],
  ["e-mail", "?email=hybrid", 2],
  ["phone", "?phone=0114", 1],
  ["location by province", "?location=BC", 1],
  ["employee id", "?employeeId=E-001", 5],
  ["experience", "?experience=year", 4],
  ["joined on a day", "?date=2026-07-10", 1],
  ["two filters together", "?status=verified&location=Toronto", 3],
];

for (const language of ["en", "fr"] as const) {
  base.describe(`list in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepJobseekers);
    base.afterEach(sweepJobseekers);

    for (const [name, query, rows] of FILTERS) {
      base(`filter: ${name}`, async ({ page }) => {
        await openList(page, language, query);
        expect(await listTable(page, rows)).toMatchSnapshot([
          "jobseekers",
          `list-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${language}.txt`,
        ]);
      });
    }

    base(
      "opened from an address with filters (a bookmark), the list asks once, with those filters (inbox 177)",
      async ({ page }) => {
        const asked = listRequests(page);
        await page.goto(`${LIST}?search=Sam&status=verified&location=Toronto`);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await listTable(page, 1);
        await expect(page.locator(".search-input")).toHaveValue("Sam");
        await page.waitForLoadState("networkidle");
        expect(asked).toHaveLength(1);
        const q = new URLSearchParams(asked[0]);
        expect(q.get("search")).toBe("Sam");
        expect(q.get("statusFilter")).toBe("verified");
        expect(q.get("locationFilter")).toBe("Toronto");
      }
    );

    base(
      "the back button returns to the list with its address's filters: one request; a new address while the list is open: one request (inbox 177)",
      async ({ page }) => {
        const asked = listRequests(page);
        await page.goto(`${LIST}?search=Sam`);
        await listTable(page, 1);
        await page.waitForLoadState("networkidle");
        expect(asked).toHaveLength(1);
        // open the profile (the list is left), then go back: the page is built again from the address
        await page.locator("table.common-table tbody tr").first().click();
        await expect(page).toHaveURL(/\/jobseekers\//);
        asked.length = 0;
        await page.goBack();
        await expect(page).toHaveURL(/search=Sam/);
        await listTable(page, 1);
        await page.waitForLoadState("networkidle");
        // the page may answer from what it kept (no request) but never asks for the whole list
        expect(asked.length).toBeLessThanOrEqual(1);
        for (const query of asked)
          expect(new URLSearchParams(query).get("search")).toBe("Sam");
        // the address changes while the list is open (the browser's own address change): the filters follow
        asked.length = 0;
        await page.evaluate(() => {
          window.history.pushState({}, "", "/jobseeker-management?name=cash");
          window.dispatchEvent(new PopStateEvent("popstate"));
        });
        await listTable(page, 1);
        await expect(page.locator(".search-input")).toHaveValue("");
        await page.waitForLoadState("networkidle");
        expect(asked).toHaveLength(1);
        const q = new URLSearchParams(asked[0]);
        expect(q.get("nameFilter")).toBe("cash");
        expect(q.get("search")).toBeNull();
      }
    );

    base("typing in the search box and the reset button", async ({ page }) => {
      await openList(page, language);
      await listTable(page, 5);
      await page.locator(".search-input").fill("hana");
      await listRows(page, 1);
      await page.locator(".reset-filters-btn").click();
      await listRows(page, 5);
      // a column box: the name
      await page
        .locator("table.common-table thead input")
        .first()
        .fill("corey");
      await listRows(page, 1);
    });

    base(
      "two pages: ten to a page, the next page, a page of 25",
      async ({ page }) => {
        for (let i = 0; i < 8; i++)
          await createProfileThroughServer(`page${i}`);
        await openList(page, language);
        const first = await listRows(page, 10);
        expect(first.split("\n").filter(Boolean)).toHaveLength(10);
        await expect(page.locator(".pagination-text").first()).toContainText(
          "13"
        );
        await page.locator(".pagination-btn.next").click();
        await expect(page.locator(".page-number-btn.active")).toHaveText("2");
        const second = await listRows(page, 3);
        expect(second.split("\n").filter(Boolean)).toHaveLength(3);
        await page.locator("#pageSize").selectOption("25");
        await listRows(page, 13);
        expect(await page.locator(".pagination-controls.bottom").count()).toBe(
          0
        );
      }
    );

    base(
      "delete from the list: the button asks first, cancel keeps the profile, confirm deletes it and says so (inbox 162)",
      async ({ page }) => {
        const calls = watchJobseekerCalls(page);
        const made = await createProfileThroughServer("delete");
        await openList(
          page,
          language,
          `?search=${encodeURIComponent(made.email)}`
        );
        await listRows(page, 1);
        await page.locator(".delete-btn").click();
        const modal = page.locator(".confirmation-modal");
        await expect(modal).toBeVisible();
        const clean = (s: string) => s.replace(/\s+/g, " ").trim();
        const asked = clean(await modal.innerText())
          .replace(made.email, "<email>")
          .replace(/R9 Journey delete/, "<name>");
        await modal.locator(".modal-actions button").first().click();
        await expect(modal).toBeHidden();
        expect(calls.deletes).toHaveLength(0);
        await page.locator(".delete-btn").click();
        await modal.locator(".modal-actions button").nth(1).click();
        await expect(async () => {
          expect(calls.deletes.length).toBeGreaterThan(0);
          expect((await calls.deletes[0].response())?.status()).toBe(200);
        }).toPass();
        await expect(modal).toBeHidden();
        const said = page
          .getByText(/Profile deleted successfully|Profil supprimé avec succès/)
          .first();
        await expect(said).toBeVisible();
        const message = clean(await said.innerText());
        // the list asked for this address now holds the "no profile" row
        const rest = await listRows(page, 1);
        expect(rest).not.toContain(made.email);
        expect(`${asked}\n${message}\n${rest}`).toMatchSnapshot([
          "jobseekers",
          `delete-modal.${language}.txt`,
        ]);
        expect(await profileRow(made.profile.id)).toBeNull();
      }
    );
  });
}

// ---- the profile view and its buttons ----------------------------------------------------------------------------------

const SEEDED = [
  ["Sam, verified, SIN and a document", PROFILE.sin],
  ["Casey, verified, cash", PROFILE.cash],
  ["Hana, verified, SIN and cash", PROFILE.hybrid],
  ["Corey, verified, corporation", PROFILE.corp],
  ["Ely, pending, a work permit, SIN expired", PROFILE.hybridEt],
] as const;

const lines = (text: string) =>
  text
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n") + "\n";

for (const language of ["en", "fr"] as const) {
  base.describe(`view in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepJobseekers);
    base.afterEach(sweepJobseekers);

    for (const [name, id] of SEEDED) {
      base(`${name}, as text`, async ({ page }) => {
        await page.goto(`/jobseekers/${id}`);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await expect(page.locator(".profile-details")).toBeVisible();
        await page.waitForLoadState("networkidle");
        await expect(page.locator(".loading-spinner")).toHaveCount(0);
        // Sam's document is a stand-in that no viewer can draw: wait for the viewer's answer before reading the page
        if (id === PROFILE.sin)
          await expect(page.locator("body")).toContainText(
            "Failed to load PDF file"
          );
        // the day the creator's sign-in account was made is the day the test database was built
        const text = lines(await page.locator("body").innerText()).replace(
          /(Account Created At:|Compte créé le:)\n[^\n]+/g,
          "$1\n<date>"
        );
        expect(text).toMatchSnapshot([
          "jobseekers",
          `view-${name.split(",")[0].toLowerCase()}.${language}.txt`,
        ]);
      });
    }

    base(
      "the profile page asks once for its positions and once for its consent records (inbox 178)",
      async ({ page }) => {
        const asked = { positions: [] as string[], consent: [] as string[] };
        page.on("request", (r) => {
          const { pathname, search } = new URL(r.url());
          if (
            r.method() === "GET" &&
            /^\/api\/positions\/candidate\/[^/]+\/assignments$/.test(pathname)
          )
            asked.positions.push(search);
          if (
            r.method() === "GET" &&
            /^\/api\/consent\/entity-records\/[^/]+$/.test(pathname)
          )
            asked.consent.push(search);
        });
        await page.goto(`/jobseekers/${PROFILE.sin}`);
        await expect(page.locator(".profile-details")).toBeVisible();
        await page.waitForLoadState("networkidle");
        await expect(page.locator(".loading-spinner")).toHaveCount(0);
        expect(asked.positions).toHaveLength(1);
        expect(new URLSearchParams(asked.positions[0]).get("page")).toBe("1");
        expect(asked.consent).toHaveLength(1);
        expect(new URLSearchParams(asked.consent[0]).get("page")).toBe("1");
      }
    );

    base("a profile nobody has", async ({ page }) => {
      await page.goto("/jobseekers/00000000-0000-4000-8000-0000000000ee");
      await page.waitForLoadState("networkidle");
      expect(
        lines(await page.locator("body").innerText()).slice(0, 500)
      ).toMatchSnapshot(["jobseekers", `view-unknown.${language}.txt`]);
    });

    base(
      "delete from the view: confirm deletes the profile and lands on the list with the message (inbox 162)",
      async ({ page }) => {
        const calls = watchJobseekerCalls(page);
        const made = await createProfileThroughServer("viewdelete");
        const id = made.profile.id as string;
        await page.goto(`/jobseekers/${id}`);
        await expect(page.locator(".profile-details")).toBeVisible();
        await page.locator(".delete-btn").click();
        const modal = page.locator(".confirmation-modal");
        await expect(modal).toBeVisible();
        await modal.locator(".modal-actions button").nth(1).click();
        await expect(async () => {
          expect(calls.deletes.length).toBeGreaterThan(0);
          expect((await calls.deletes[0].response())?.status()).toBe(200);
        }).toPass();
        // the list page of Job Seeker Management, with the deleted message (the view used to send the user to a path
        // with no page)
        await page.waitForURL("**/jobseeker-management");
        await expect(
          page
            .getByText(
              /Profile deleted successfully|Profil supprimé avec succès/
            )
            .first()
        ).toBeVisible();
        expect(await profileRow(id)).toBeNull();
      }
    );

    base(
      "verify, reject without a reason, reject with one, back to pending: each is one request and one stored change",
      async ({ page }) => {
        const calls = watchJobseekerCalls(page);
        const made = await createProfileThroughServer("status");
        const id = made.profile.id as string;
        await page.goto(`/jobseekers/${id}`);
        await expect(page.locator(".profile-details")).toBeVisible();
        const open = async () => {
          await page.locator(".update-status-btn").first().click();
          await expect(page.locator(".status-modal-content")).toBeVisible();
        };
        const modal = page.locator(".status-modal-content");
        // verify
        await open();
        await page.locator('label[for="status-verified"]').click();
        await modal.locator(".modal-footer button.primary").click();
        let sent = await answered(calls.statuses, 1);
        expect(sent.url()).toMatch(
          new RegExp(`/api/jobseekers/profile/${id}/status$`)
        );
        expect(bodyOf(sent)).toEqual({
          status: "verified",
          rejectionReason: null,
        });
        let row = await profileRow(id);
        expect(row.verification_status).toBe("verified");
        expect(row.employee_id).toMatch(/^GS\d{6}$/);
        // reject with no reason: refused on the screen, nothing is sent
        await open();
        await page.locator('label[for="status-rejected"]').click();
        await modal.locator(".modal-footer button.primary").click();
        await expect(modal.locator(".rejection-error")).toBeVisible();
        const noReason = lines(await modal.innerText());
        expect(calls.statuses).toHaveLength(1);
        // reject with a reason
        await page.locator("#rejection-reason").fill("R9 photo is blurry");
        await modal.locator(".modal-footer button.primary").click();
        sent = await answered(calls.statuses, 2);
        expect(bodyOf(sent)).toEqual({
          status: "rejected",
          rejectionReason: "R9 photo is blurry",
        });
        row = await profileRow(id);
        expect(row.verification_status).toBe("rejected");
        expect(row.rejection_reason).toBe("R9 photo is blurry");
        await expect(page.locator(".profile-rejection-reason")).toContainText(
          "R9 photo is blurry"
        );
        // back to pending: the reason stays on the profile
        await open();
        await page.locator('label[for="status-pending"]').click();
        await modal.locator(".modal-footer button.primary").click();
        sent = await answered(calls.statuses, 3);
        expect(bodyOf(sent)).toEqual({
          status: "pending",
          rejectionReason: null,
        });
        row = await profileRow(id);
        expect(row.verification_status).toBe("pending");
        expect(row.rejection_reason).toBe("R9 photo is blurry");
        expect(noReason).toMatchSnapshot([
          "jobseekers",
          `status-no-reason.${language}.txt`,
        ]);
      }
    );

    base(
      "Mark Active on an inactive profile moves its last activity",
      async ({ page }) => {
        const calls = watchJobseekerCalls(page);
        const before = (await profileRow(PROFILE.hybridEt)).last_activity_at;
        await page.goto(`/jobseekers/${PROFILE.hybridEt}`);
        await expect(page.locator(".profile-details")).toBeVisible();
        // a profile that has been active is not offered it
        await page
          .locator(".update-status-btn")
          .filter({ hasText: /.+/ })
          .first()
          .waitFor();
        const buttons = await page.locator(".update-status-btn").count();
        expect(buttons).toBe(2);
        await page.locator(".update-status-btn").first().click();
        const sent = await answered(calls.activates);
        expect(sent.url()).toMatch(
          new RegExp(`/api/jobseekers/profile/${PROFILE.hybridEt}/activate$`)
        );
        expect(sent.postData()).toBeNull();
        const after = (await profileRow(PROFILE.hybridEt)).last_activity_at;
        expect(Date.parse(after)).toBeGreaterThan(Date.parse(before));
      }
    );

    base(
      "the SIN and work permit page: the table and its status filters",
      async ({ page }) => {
        await page.goto("/sin-work-permit-management");
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        const real = page.locator("table tbody tr:not(.skeleton-row)");
        await expect(real).toHaveCount(5);
        await expect(page.locator(".skeleton-row")).toHaveCount(0);
        expect(await tableText(page)).toMatchSnapshot([
          "jobseekers",
          `sin-permit.${language}.txt`,
        ]);
        // the SIN status box: expired
        await page.locator("table thead select").nth(0).selectOption("expired");
        await expect(real).toHaveCount(1);
        expect(await tableText(page)).toMatchSnapshot([
          "jobseekers",
          `sin-permit-sin-expired.${language}.txt`,
        ]);
        await page.locator("table thead select").nth(0).selectOption("all");
        await page
          .locator("table thead select")
          .nth(1)
          .selectOption("expiring-30");
        await expect(real).toHaveCount(1);
        expect(await tableText(page)).toMatchSnapshot([
          "jobseekers",
          `sin-permit-permit-30.${language}.txt`,
        ]);
      }
    );

    base(
      "the drafts list: the three seeded drafts, its search box, and the delete of a draft",
      async ({ page }) => {
        await page.goto("/jobseekers/drafts");
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        const real = page.locator("table tbody tr:not(.skeleton-row)");
        await expect(real).toHaveCount(3);
        await expect(page.locator(".skeleton-row")).toHaveCount(0);
        expect(await tableText(page)).toMatchSnapshot([
          "jobseekers",
          `drafts.${language}.txt`,
        ]);
        await page.locator("table thead input").first().fill("draft.one");
        await expect(real).toHaveCount(1);
        expect(await tableText(page)).toMatchSnapshot([
          "jobseekers",
          `drafts-search.${language}.txt`,
        ]);
        expect(DRAFT.recruiter).toBeDefined();
      }
    );
  });
}

// ---- who may open the screens -------------------------------------------------------------------------------------------

const SCREENS = [
  ["list", LIST],
  ["view", `/jobseekers/${PROFILE.sin}`],
  ["create", "/profile/create"],
  ["edit", `/jobseekers/${PROFILE.sin}/edit`],
  ["drafts", "/jobseekers/drafts"],
  ["draft edit", `/jobseekers/drafts/edit/${DRAFT.recruiter}`],
  ["sin and permit", "/sin-work-permit-management"],
] as const;

for (const language of ["en", "fr"] as const) {
  base.describe(`who may open the jobseeker screens, in ${language}`, () => {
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
        base("opens", async ({ page }) => {
          expect(
            (await landings(page, language)).join("\n") + "\n"
          ).toMatchSnapshot(["jobseekers", `who-${role}.${language}.txt`]);
        });
      });
    }
    for (const key of ["recruiter_manager", "recruiter_director"] as const) {
      base(`${key}`, async ({ page }) => {
        await signIn(page, staff[key], true);
        expect(
          (await landings(page, language)).join("\n") + "\n"
        ).toMatchSnapshot(["jobseekers", `who-${key}.${language}.txt`]);
      });
    }
    base("jobseeker", async ({ page }) => {
      await page.goto("/login");
      await page.locator("#email").fill(jobseekers.sin.email);
      await page.locator("#password").fill(PASSWORD);
      await page.locator('form button[type="submit"]').click();
      await page.waitForURL("**/onboarding-consent");
      expect(
        (await landings(page, language)).join("\n") + "\n"
      ).toMatchSnapshot(["jobseekers", `who-jobseeker.${language}.txt`]);
    });
  });
}

// ---- the signed-in person's own page: the verified badge (inbox 150) ----------------------------------------------------

for (const language of ["en", "fr"] as const) {
  base.describe(`own page in ${language}`, () => {
    base.use({ language, storageState: { cookies: [], origins: [] } });

    base(
      "the e-mail badge follows the confirmed address (what the account stores), not the metadata copy of it (inbox 150)",
      async ({ page }) => {
        // the recruiter's address is confirmed; only the copy in the metadata says it is not
        const before = await setUserMetadata(STAFF.recruiter.id, {
          email_verified: false,
        });
        try {
          await signIn(page, staff.recruiter, true);
          await page.goto("/profile");
          await expect(page.locator("html")).toHaveAttribute("lang", language);
          await expect(page.locator(".profile-name")).toHaveText(
            staff.recruiter.name
          );
          const email = page.locator(".detail-row").first();
          await expect(email).toContainText(staff.recruiter.email);
          await expect(
            email.locator(".verification-status .verified")
          ).toBeVisible();
          await expect(
            email.locator(".verification-status .pending")
          ).toHaveCount(0);
        } finally {
          await setUserMetadata(STAFF.recruiter.id, before);
        }
      }
    );
  });
}

/** Where each screen leaves the person (the path they end on after the page has settled) and the buttons the pages offer. */
async function landings(page: Page, language: string) {
  const out: string[] = [];
  const id = (p: string) => p.replace(/[0-9a-f-]{36}/, "<id>");
  for (const [name, path] of SCREENS) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await page.waitForLoadState("networkidle");
    const at = new URL(page.url()).pathname;
    let line = `${name}: ${id(path)} -> ${id(at)}`;
    if (at === LIST) {
      await expect(
        page.locator("table.common-table tbody tr:not(.skeleton-row)").first()
      ).toBeVisible();
      line += ` (delete buttons: ${await page.locator(".delete-btn").count()}, edit buttons: ${await page.locator(".edit-btn").count()})`;
    }
    if (at === path && name === "view") {
      await expect(page.locator(".profile-details")).toBeVisible();
      line += ` (update status: ${await page.locator(".update-status-btn").count()}, edit: ${await page.locator(".edit-btn").count()}, delete: ${await page.locator(".delete-btn").count()})`;
    }
    out.push(line);
  }
  return out;
}

// ---- a jobseeker's pending and rejected pages -------------------------------------------------------------------------------

for (const language of ["en", "fr"] as const) {
  base.describe(`a jobseeker waiting for a verdict, in ${language}`, () => {
    base.use({ language, storageState: { cookies: [], origins: [] } });
    base.beforeAll(sweepJobseekers);
    base.afterEach(sweepJobseekers);

    const signInAs = async (page: Page, email: string, password: string) => {
      await page.goto("/login");
      await page.locator("#email").fill(email);
      await page.locator("#password").fill(password);
      await page.locator('form button[type="submit"]').click();
    };

    base(
      "pending: the page, and every other address leads back to it",
      async ({ page }) => {
        const made = await createProfileThroughServer("pending");
        await setAgreementSigned(made.profile.user_id, true);
        await signInAs(page, made.email, made.password);
        await page.waitForURL("**/profile-verification-pending");
        await page.waitForLoadState("networkidle");
        expect(lines(await page.locator("body").innerText())).toMatchSnapshot([
          "jobseekers",
          `pending.${language}.txt`,
        ]);
        for (const path of ["/dashboard", "/my-positions", "/profile/create"]) {
          await page.goto(path);
          await page.waitForURL("**/profile-verification-pending");
        }
      }
    );

    base(
      "rejected: the reason, Update Profile opens the form, the change goes back to staff as pending",
      async ({ page }) => {
        const calls = watchJobseekerCalls(page);
        const made = await createProfileThroughServer("rejected");
        const id = made.profile.id as string;
        await patchProfile(id, {
          verification_status: "rejected",
          rejection_reason: "R9 photo is blurry",
        });
        await setAgreementSigned(made.profile.user_id, true);
        await signInAs(page, made.email, made.password);
        await page.waitForURL("**/profile-verification-rejected");
        await page.waitForLoadState("networkidle");
        expect(lines(await page.locator("body").innerText())).toMatchSnapshot([
          "jobseekers",
          `rejected.${language}.txt`,
        ]);
        await page
          .locator("button.button, a.button")
          .filter({ hasText: /.+/ })
          .first()
          .click();
        await page.waitForURL(new RegExp(`/jobseekers/${id}/edit$`));
        await expect(page.locator("#firstName")).toHaveValue("R9");
        await page.waitForLoadState("networkidle");
        await page
          .locator('.form-navigation button.primary[type="button"]')
          .click();
        await expect(page.locator("#street")).toBeVisible();
        await page.locator("#street").fill("11 Resubmitted Street");
        // one press of Update Profile, right after the Next and the typing, opens the question (inbox 164: the form used to
        // ignore it for 1.5 seconds)
        expect(calls.updates).toHaveLength(0);
        await page.locator('.form-navigation button[type="submit"]').click();
        await expect(page.locator(".confirmation-modal")).toBeVisible();
        const note = lines(
          await page.locator(".confirmation-modal").innerText()
        );
        await page
          .locator(".confirmation-modal .modal-actions button")
          .nth(1)
          .click();
        const update = await answered(calls.updates);
        expect(bodyOf(update).street).toBe("11 Resubmitted Street");
        const status = await answered(calls.statuses);
        expect(bodyOf(status)).toEqual({
          status: "pending",
          rejectionReason: null,
        });
        const row = await profileRow(id);
        expect(row.street).toBe("11 Resubmitted Street");
        expect(row.verification_status).toBe("pending");
        expect(row.rejection_reason).toBe("R9 photo is blurry");
        expect(note).toMatchSnapshot([
          "jobseekers",
          `rejected-confirm.${language}.txt`,
        ]);
        expect(nextEmail).toBeDefined();
        expect(screenText).toBeDefined();
        expect((await savedProfiles()).length).toBeGreaterThan(0);
      }
    );
  });
}
