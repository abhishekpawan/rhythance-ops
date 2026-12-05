// The "Pay by job" table on the jobseeker dashboard (spec ops/specs/2026-12-05-jobseeker-pay-table.md), in English
// and French, as the seeded jobseeker Sam Sinclair:
//   - with the flag `jobseeker_pay_table` off the card is not there;
//   - with it on: the four columns, the three seeded timesheets newest week first (position name only, hours, gross pay
//     before deductions), the footnote, and an answer from the server that carries exactly five keys per row (no bill
//     rate, invoice amount, client name or hourly rate, so the markup cannot be worked out).
// Borrows two things and puts both back: the flag row (written straight into the table, then removed) and Sam's
// `employment_agreement_signed` (the app holds a jobseeker on the agreement page without it).
import { type Browser } from "@playwright/test";
import { expect, signIn, test } from "../support/fixtures";
import { PASSWORD, jobseekers, staff } from "../support/accounts";
import { requireLocal } from "../../server/tests/support/local-only.mjs";
import { localStack } from "../../server/tests/support/stack.mjs";

test.describe.configure({ mode: "serial" });

const FLAG = "jobseeker_pay_table";
const stack = (() => {
  requireLocal();
  return localStack();
})();
const service = {
  apikey: stack.serviceKey,
  Authorization: `Bearer ${stack.serviceKey}`,
  "Content-Type": "application/json",
};

const sam = jobseekers.sin;

async function samId(): Promise<string> {
  const r = await fetch(`${stack.apiUrl}/auth/v1/admin/users?per_page=200`, {
    headers: service,
  });
  const user = ((await r.json()).users as any[]).find(
    (u) => u.email === sam.email
  );
  expect(user).toBeTruthy();
  return user.id as string;
}

async function setSigned(id: string, signed: boolean) {
  const r = await fetch(`${stack.apiUrl}/auth/v1/admin/users/${id}`, {
    method: "PUT",
    headers: service,
    body: JSON.stringify({
      user_metadata: { employment_agreement_signed: signed ? true : null },
    }),
  });
  expect(r.status).toBe(200);
}

/**
 * Switches the flag through the Feature Flags screen as the super admin, the way the app does (the route also
 * empties the server's flag cache: the test server's clock stands still, so the cache would never run out).
 * "on" flips the switch; "off" resets the flag to its default (the stored row is deleted).
 */
async function setFlag(browser: Browser, on: boolean) {
  const context = await browser.newContext();
  await context.addInitScript(() => localStorage.setItem("app-language", "en"));
  const page = await context.newPage();
  await signIn(page, staff.superadmin, true);
  await page.goto("/feature-flags");
  const card = page.locator(".ff-card", {
    has: page.locator(`code:text-is("${FLAG}")`),
  });
  await expect(card).toBeVisible();
  const sw = card.getByRole("switch");
  const isOn = (await sw.getAttribute("aria-checked")) === "true";
  if (on && !isOn) {
    await sw.click();
    await page.locator(".confirmation-modal").waitFor();
    await page
      .locator(".confirmation-modal .modal-actions button")
      .last()
      .click();
    await expect(sw).toHaveAttribute("aria-checked", "true");
  } else if (!on && card.locator(".ff-reset")) {
    if (await card.locator(".ff-reset").count()) {
      await card.locator(".ff-reset").click();
      await expect(sw).toHaveAttribute("aria-checked", "false");
    }
  }
  await context.close();
}

for (const language of ["en", "fr"] as const) {
  test.describe(`Pay by job, ${language}`, () => {
    test.use({ language });
    let id = "";

    test.beforeAll(async () => {
      id = await samId();
      await setSigned(id, true);
    });
    test.afterAll(async ({ browser }) => {
      await setFlag(browser, false);
      await setSigned(id, false);
    });

    const T = {
      en: {
        title: "Pay by job",
        columns: ["Date (week ending)", "Job", "Hours Paid", "Gross Pay"],
        foot: "All pay is subject to statutory deductions.",
        rows: [
          ["Nov 14, 2026", "Forklift Operator", "50", "$1,100.00"],
          ["Nov 7, 2026", "Warehouse Associate", "40", "$800.00"],
          ["Sep 26, 2026", "Line Cook Helper", "40", "$800.00"],
        ],
      },
      fr: {
        title: "Paie par emploi",
        columns: [
          "Date (fin de semaine)",
          "Emploi",
          "Heures payées",
          "Paie brute",
        ],
        foot: "Toute la paie est assujettie aux retenues légales.",
        rows: [
          ["Nov 14, 2026", "Forklift Operator", "50", "$1,100.00"],
          ["Nov 7, 2026", "Warehouse Associate", "40", "$800.00"],
          ["Sep 26, 2026", "Line Cook Helper", "40", "$800.00"],
        ],
      },
    }[language];

    async function openDashboard(page: import("@playwright/test").Page) {
      await page.goto("/login");
      await page.locator("#email").fill(sam.email);
      await page.locator("#password").fill(PASSWORD);
      await page.locator('form button[type="submit"]').click();
      await page.waitForURL("**/dashboard");
      await expect(page.locator(".dashboard-grid")).toBeVisible();
    }

    test("flag off: no pay table on the dashboard", async ({
      page,
      browser,
    }) => {
      await setFlag(browser, false);
      await openDashboard(page);
      await page.waitForLoadState("networkidle");
      await expect(page.locator(".pay-table-card")).toHaveCount(0);
    });

    test("flag on: the table, the footnote and an answer without the markup", async ({
      page,
      browser,
    }) => {
      await setFlag(browser, true);
      const answer = page.waitForResponse((r) =>
        r.url().includes("/pay-table")
      );
      await openDashboard(page);
      const body = await (await answer).json();

      // the server's answer: exactly five keys per row, nothing of the markup
      expect(body.total).toBe(3);
      for (const row of body.rows) {
        expect(Object.keys(row).sort()).toEqual([
          "grossPay",
          "hours",
          "id",
          "positionTitle",
          "weekEndDate",
        ]);
      }
      expect(JSON.stringify(body)).not.toMatch(
        /bill|invoice|client|company|employer|deduction/i
      );

      const card = page.locator(".pay-table-card");
      await expect(card).toBeVisible();
      await expect(card.locator(".pay-table-title")).toHaveText(T.title);
      await expect(card.locator("thead th")).toHaveText(T.columns);
      const rows = await card
        .locator("tbody tr")
        .evaluateAll((trs) =>
          trs.map((tr) =>
            Array.from(tr.querySelectorAll("td")).map((td) =>
              (td.textContent || "").trim()
            )
          )
        );
      expect(rows).toEqual(T.rows);
      await expect(card.locator(".pay-table-footnote")).toHaveText(T.foot);

      // the rows add up to the Gross Amount card (2,700.00) and the page does not scroll sideways
      const sum = body.rows.reduce(
        (s: number, r: { grossPay: number }) => s + r.grossPay,
        0
      );
      expect(sum).toBe(2700);
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(wide).toBe(false);

      await page.screenshot({
        path: `test-results/pay-table-${language}.png`,
        fullPage: true,
      });
    });
  });
}
