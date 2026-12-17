// Users and roles, the screens (R-10, gate), in English and in French:
//   /all-users-management   the list with its filters and paging, the role window, the manager window, "invite again" (the admin only)
//   /invite-recruiter       the invitation form
//   /recruiter-hierarchy    the chart of admins, managers and the people under them
//   /profile                the signed-in person's own page (a screen of Auth and users since R-9)
//   who may open which screen, role by role (the screens answer by sending the others to the dashboard)
//
// The filters are set through the address (`?email=...`: the list reads them on opening). Accounts a journey makes have
// the address prefix `journey.` and are removed after each test. The words these screens print are English in most
// places even in French (inbox rows from R-10): the French run records the same lines with the frame in French.
import { type Page } from "@playwright/test";
import { expect, signIn, test as base } from "../support/fixtures";
import { PASSWORD, staff } from "../support/accounts";
import { AUTH_EXTRA, STAFF } from "../../server/tests/seed/ids.mjs";
import { screenText } from "../support/screen";
import { choose } from "../support/ui";
import {
  accountByEmail,
  bodyOf,
  makeAccount,
  storedAccount,
  sweepAccounts,
  usersTable,
  watchCalls,
} from "../support/auth-screens";

base.describe.configure({ mode: "serial" });

const LIST = "/all-users-management";
const INVITE = "/invite-recruiter";
const HIERARCHY = "/recruiter-hierarchy";

const WORDS = {
  en: {
    setRoles: "Set Roles",
    setManager: "Set Manager",
    save: "Save",
    updated: "Updated successfully",
    sales: "Sales",
    bookkeeper: "Bookkeeper",
    inviteAgain: "Invite Again",
    sendInvite: "Send Invite",
    invitationSent: "Invitation sent successfully.",
    resetFilters: "Reset Filters",
  },
  fr: {
    setRoles: "Définir les rôles",
    setManager: "Définir le gestionnaire",
    save: "Sauvegarder",
    updated: "Mis à jour avec succès",
    sales: "Ventes",
    bookkeeper: "Teneur de livres",
    inviteAgain: "Inviter à nouveau",
    sendInvite: "Envoyer l'invitation",
    invitationSent: "Invitation envoyée avec succès.",
    resetFilters: "Réinitialiser les filtres",
  },
} as const;

/**
 * The list once the screen is quiet: the loader is gone and the rows are drawn. The first time the dev server is asked
 * for this screen it may still be preparing its parts and the page loads empty; the page is then opened once more.
 */
async function listRows(page: Page, rows: number) {
  const real = page.locator(".common-table tbody tr:not(.skeleton-row)");
  await expect(async () => {
    try {
      await expect(real).toHaveCount(rows, { timeout: 10_000 });
    } catch (error) {
      await page.reload();
      throw error;
    }
  }).toPass({ timeout: 40_000 });
  return usersTable(page);
}

// REPORTS-style access, from client/src/constants/accessControl.ts
const MAY_OPEN_USERS = new Set(["admin", "superadmin", "recruiter_director"]);
// the server lets only the admin invite (inbox 172), so the screen opens for the admin only
const MAY_OPEN_INVITE = new Set(["admin", "superadmin"]);

const FILTERS: Array<[string, string, number]> = [
  ["recruiter addresses", "?email=recruiter.", 5],
  ["global search", "?search=pinned", 1],
  ["name", "?name=Nora", 1],
  ["phone", "?phone=550162", 1],
  ["not verified", "?emailVerified=false&email=jobseeker.unconfirmed", 1],
  ["role", "?userRole=recruiter_director&email=recruiter.director", 1],
  ["manager", `?managerId=${AUTH_EXTRA.pinned.managerId}`, 1],
  ["nobody", "?search=nobody-has-this-name", 0],
];

for (const language of ["en", "fr"] as const) {
  const W = WORDS[language];

  base.describe(`all users in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.afterEach(() => sweepAccounts());

    for (const [name, query, rows] of FILTERS) {
      base(`filter: ${name}`, async ({ page }) => {
        await page.goto(`${LIST}${query}`);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        if (rows === 0) {
          await expect(
            page.locator(".common-table .empty-state")
          ).toBeVisible();
          await expect(page.locator(".skeleton-row")).toHaveCount(0);
          return;
        }
        expect(await listRows(page, rows)).toMatchSnapshot([
          "users",
          `list-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${language}.txt`,
        ]);
      });
    }

    base("typing in the boxes and the reset button", async ({ page }) => {
      await page.goto(`${LIST}?email=recruiter.`);
      await listRows(page, 5);
      await page.locator(".search-input").fill("pinned");
      await listRows(page, 1);
      await page.locator("button.reset-filters-btn").click();
      await expect(
        page.locator(".common-table tbody tr").first()
      ).toBeVisible();
      await expect(page.locator(".search-input")).toHaveValue("");
      await page
        .locator(".column-search-input")
        .nth(1)
        .fill("recruiter.nophone");
      await listRows(page, 1);
    });

    base("paging: ten to a page", async ({ page }) => {
      await page.goto(`${LIST}?limit=10`);
      await expect(
        page.locator(".common-table tbody tr").first()
      ).toBeVisible();
      await expect(page.locator(".skeleton-row")).toHaveCount(0);
      await expect(page.locator(".common-table tbody tr")).toHaveCount(10);
      const bar = page.locator(".pagination-controls.bottom");
      await expect(bar).toContainText(/1 \S+ [2-9]/);
      await bar.locator("button.pagination-btn.next").click();
      await expect(
        page.locator(".pagination-controls.bottom .page-number-btn.active")
      ).toHaveText("2");
      await page.locator("#pageSize").selectOption("100");
      await expect(page.locator(".pagination-controls.bottom")).toHaveCount(0);
    });

    base("a recruiter's roles are set in the window", async ({ page }) => {
      const made = await makeAccount({
        tag: "role",
        type: "recruiter",
        name: "Role Journey",
      });
      const calls = watchCalls(page);
      await page.goto(`${LIST}?email=${made.email}`);
      await listRows(page, 1);
      await page.getByRole("button", { name: W.setRoles }).click();
      const modal = page.locator(".status-modal-content");
      await expect(modal).toContainText(made.name);
      expect(await screenText(page, ".status-modal-content")).toMatchSnapshot([
        "users",
        `roles-window.${language}.txt`,
      ]);
      await modal.getByLabel(W.sales).check();
      await modal.getByLabel(W.bookkeeper).check();
      await modal.getByRole("button", { name: W.save }).click();
      await expect(page.locator(".toast").first()).toBeVisible();
      await expect(modal).toHaveCount(0);
      const sent = calls.of("PATCH", /\/roles$/);
      expect(sent).toHaveLength(1);
      expect(new URL(sent[0].url()).pathname).toBe(
        `/api/users/${made.id}/roles`
      );
      // the window starts from the roles the account has and adds each tick, in the order ticked
      expect(bodyOf(sent[0])).toEqual({
        roles: ["recruiter", "sales", "bookkeeper"],
      });
      const stored = await storedAccount(made.id);
      expect(stored.app_metadata.user_role).toEqual([
        "recruiter",
        "sales",
        "bookkeeper",
      ]);
      expect(stored.user_metadata.user_role).toEqual([
        "recruiter",
        "sales",
        "bookkeeper",
      ]);
      expect(stored.app_metadata.user_type).toBe("recruiter");
    });

    base("only a recruiter-type account has roles to set", async ({ page }) => {
      const js = await makeAccount({
        tag: "jobseeker",
        type: "jobseeker",
        name: "Jobseeker Journey",
      });
      await page.goto(`${LIST}?email=${js.email}`);
      await listRows(page, 1);
      await expect(page.getByRole("button", { name: W.setRoles })).toHaveCount(
        0
      );
      await expect(
        page.getByRole("button", { name: W.setManager })
      ).toHaveCount(0);
    });

    base("a manager is set in the window and taken away", async ({ page }) => {
      const made = await makeAccount({
        tag: "manager",
        type: "recruiter",
        name: "Manager Journey",
      });
      const calls = watchCalls(page);
      await page.goto(`${LIST}?email=${made.email}`);
      await listRows(page, 1);
      await page.getByRole("button", { name: W.setManager }).click();
      const modal = page.locator(".status-modal-content");
      await expect(modal).toContainText(made.name);
      await choose(page, 0, STAFF.recruiter_manager.name);
      await modal.getByRole("button", { name: W.save }).click();
      await expect(modal).toHaveCount(0);
      const sent = calls.of("PATCH", /\/manager$/);
      expect(sent).toHaveLength(1);
      expect(new URL(sent[0].url()).pathname).toBe(
        `/api/users/${made.id}/manager`
      );
      expect(bodyOf(sent[0])).toEqual({
        managerId: STAFF.recruiter_manager.id,
      });
      expect(
        (await storedAccount(made.id)).user_metadata.hierarchy.manager_id
      ).toBe(STAFF.recruiter_manager.id);
      await expect(page.locator(".manager-cell").first()).toContainText(
        STAFF.recruiter_manager.name
      );

      // taken away again: the dropdown's clear button, then Save
      await page.getByRole("button", { name: W.setManager }).click();
      await page
        .locator(".status-modal-content .custom-dropdown-clear")
        .click();
      await page
        .locator(".status-modal-content")
        .getByRole("button", { name: W.save })
        .click();
      await expect(page.locator(".status-modal-content")).toHaveCount(0);
      expect(bodyOf(calls.of("PATCH", /\/manager$/)[1])).toEqual({
        managerId: null,
      });
      expect(
        (await storedAccount(made.id)).user_metadata.hierarchy.manager_id
      ).toBeNull();
    });

    base(
      "an invited recruiter shows 'Invited' and can be invited again",
      async ({ page }) => {
        // an account of its own: the invitation changes the account, and the seeded invited recruiter stays as it is
        const made = await makeAccount({
          tag: "invited",
          type: "recruiter",
          name: "Invited Journey",
          confirmed: false,
          userMetadata: { onboarding_complete: false },
        });
        const calls = watchCalls(page);
        await page.goto(`${LIST}?email=${made.email}`);
        await listRows(page, 1);
        await expect(page.locator(".onboarding-badge.invited")).toBeVisible();
        await page.getByRole("button", { name: W.inviteAgain }).click();
        await expect(page.locator(".toast").first()).toBeVisible();
        const sent = calls.of("POST", /resend-invitation$/);
        expect(sent).toHaveLength(1);
        expect(bodyOf(sent[0])).toEqual({ userId: made.id });
        const answer = await (await sent[0].response())!.json();
        expect(answer.success).toBe(true);
      }
    );
  });

  // The recruiter director opens the list but cannot invite: the server answers the admin only (inbox 172), so the
  // screen shows the "Invited" badge and no "Invite Again" button.
  base.describe(`the list for the recruiter director in ${language}`, () => {
    base.use({ language });
    base.afterEach(() => sweepAccounts());

    base(
      "an invited recruiter shows 'Invited' and no button to invite again",
      async ({ page }) => {
        const made = await makeAccount({
          tag: "invited.director",
          type: "recruiter",
          name: "Invited Director Journey",
          confirmed: false,
          userMetadata: { onboarding_complete: false },
        });
        await signIn(page, staff.recruiter_director, true);
        await page.goto(`${LIST}?email=${made.email}`);
        await listRows(page, 1);
        await expect(page.locator(".onboarding-badge.invited")).toBeVisible();
        await expect(
          page.getByRole("button", { name: W.inviteAgain })
        ).toHaveCount(0);
      }
    );
  });

  base.describe(`invite a recruiter in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.afterEach(() => sweepAccounts("journey.invite@example.test"));

    base(
      "an empty form is refused, a filled one sends the invitation",
      async ({ page }) => {
        const calls = watchCalls(page);
        await page.goto(INVITE);
        await page.getByRole("button", { name: W.sendInvite }).click();
        await expect(page.locator(".error-container")).toBeVisible();
        expect(calls.of("POST", /invite-recruiter$/)).toHaveLength(0);
        const refused = await screenText(page, ".invite-recruiter-container");
        expect(refused).toMatchSnapshot([
          "users",
          `invite-empty.${language}.txt`,
        ]);

        await page.locator("#name").fill("Invite Journey");
        await page.locator("#email").fill("journey.invite@example.test");
        await page.getByRole("button", { name: W.sendInvite }).click();
        await expect(page.locator(".success-message")).toHaveText(
          W.invitationSent
        );
        const sent = calls.of("POST", /invite-recruiter$/);
        expect(sent).toHaveLength(1);
        expect(bodyOf(sent[0])).toEqual({
          email: "journey.invite@example.test",
          name: "Invite Journey",
        });
        const stored = await accountByEmail("journey.invite@example.test");
        expect(stored?.app_metadata.user_type).toBe("recruiter");
        expect(stored?.user_metadata.onboarding_complete).toBe(false);
        expect(stored?.email_confirmed_at).toBeFalsy();
        // the form is empty again
        await expect(page.locator("#name")).toHaveValue("");
        await expect(page.locator("#email")).toHaveValue("");
      }
    );
  });

  base.describe(`hierarchy and profile in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });

    base(
      "the chart of managers and the people under them",
      async ({ page }) => {
        await page.goto(HIERARCHY);
        await expect(page.locator(".org-chart")).toBeVisible();
        await expect(page.locator(".org-chart-skeleton")).toHaveCount(0);
        expect(await screenText(page, ".org-chart-container")).toMatchSnapshot([
          "users",
          `hierarchy.${language}.txt`,
        ]);
      }
    );

    base("the signed-in person's own page", async ({ page }) => {
      await page.goto("/profile");
      await expect(page.locator(".profile-name")).toHaveText(staff.admin.name);
      await expect(page.locator(".loading-skeleton")).toHaveCount(0);
      const text = await screenText(page, ".user-profile-container");
      expect(
        text
          // the account's own dates are the moment the seed ran
          .replace(/\b[A-Z][a-z]+ \d{1,2}, \d{4}\b/g, "<date>")
          .replace(/\b\d{1,2} [a-zéû]+\.? \d{4}\b/gi, "<date>")
          // and the time of day that follows
          .replace(/<date> (?:at|\u00e0) [^\n]+/g, "<date>")
      ).toMatchSnapshot(["users", `profile.${language}.txt`]);
    });
  });

  base.describe(`who may open the screens in ${language}`, () => {
    base.use({ language });
    for (const [key, account] of Object.entries(staff)) {
      base(`${key}`, async ({ page }) => {
        await signIn(page, account, true);
        await page.goto(LIST);
        if (MAY_OPEN_USERS.has(key)) {
          await expect(page).toHaveURL(new RegExp(`${LIST}$`));
          await expect(page.locator(".all-users-management")).toBeVisible();
          await page.goto(HIERARCHY);
          await expect(page).toHaveURL(new RegExp(`${HIERARCHY}$`));
        } else {
          await expect(page).toHaveURL(/\/dashboard$/);
          await page.goto(HIERARCHY);
          await expect(page).toHaveURL(/\/dashboard$/);
        }
        await page.goto(INVITE);
        if (MAY_OPEN_INVITE.has(key)) {
          await expect(page).toHaveURL(new RegExp(`${INVITE}$`));
        } else {
          await expect(page).toHaveURL(/\/dashboard$/);
        }
        await page.goto("/profile");
        await expect(page.locator(".profile-name")).toHaveText(account.name);
      });
    }
  });
}

base.describe(
  "the invite screen is for the admin only, like the server",
  () => {
    base.use({ language: "en" });

    // The recruiter manager, the accountant manager and the recruiter director used to open the form and be refused by the
    // server after the last step (inbox 172): the screen sends them to the dashboard and nothing is sent.
    for (const key of [
      "recruiter_manager",
      "accountant_manager",
      "recruiter_director",
    ]) {
      base(`${key} cannot open the form`, async ({ page }) => {
        await signIn(page, staff[key], true);
        const calls = watchCalls(page);
        await page.goto(INVITE);
        await expect(page).toHaveURL(/\/dashboard$/);
        await expect(page.locator("#email")).toHaveCount(0);
        expect(calls.of("POST", /invite-recruiter$/)).toHaveLength(0);
      });
    }
  }
);

// keep the unused import honest: the password is the one every account of the seed has
void PASSWORD;
