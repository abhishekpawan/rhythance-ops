// An expired sign-in token must not sign the person out (CanHire, 2026-12-11). The API client kept a token past its end
// and, on the server's 403 "Invalid or expired token", signed the person out on every device (Supabase's default, global
// sign-out). Now an expired token is renewed once and the request sent again; only when that fails is the person signed
// out, and on this device only. The server's answer is made by the test (`page.route`), so no clock has to move.
import { type Page, type Request } from "@playwright/test";
import { expect, signIn, test } from "../support/fixtures";
import { staff } from "../support/accounts";

const EXPIRED = {
  status: 403,
  contentType: "application/json",
  body: JSON.stringify({ error: "Invalid or expired token" }),
};

function watchAuth(page: Page) {
  const refreshes: Request[] = [];
  const logouts: Request[] = [];
  page.on("request", (r) => {
    const url = r.url();
    if (url.includes("/auth/v1/token") && url.includes("grant_type=refresh_token"))
      refreshes.push(r);
    if (url.includes("/auth/v1/logout")) logouts.push(r);
  });
  return { refreshes, logouts };
}

test("an expired token is renewed and the request sent again: the person stays signed in", async ({
  page,
}) => {
  await signIn(page, staff.admin, true);
  const auth = watchAuth(page);
  // the first API call after the reload is refused as expired, the ones after it pass
  let refused = 0;
  let retried = 0;
  await page.route((url) => url.pathname.startsWith("/api/"), async (route) => {
    if (refused === 0) {
      refused += 1;
      return route.fulfill(EXPIRED);
    }
    if (refused === 1 && retried === 0) retried += 1;
    return route.continue();
  });
  await page.reload();
  await expect.poll(() => auth.refreshes.length, { timeout: 15_000 }).toBeGreaterThan(0);
  await expect.poll(() => retried, { timeout: 15_000 }).toBe(1);
  await page.waitForTimeout(1_500);
  expect(new URL(page.url()).pathname).not.toBe("/login");
  expect(auth.logouts).toHaveLength(0);
});

test("a token still refused after renewing it signs the person out on this device only", async ({
  page,
}) => {
  await signIn(page, staff.admin, true);
  const auth = watchAuth(page);
  await page.route((url) => url.pathname.startsWith("/api/"), (route) =>
    route.fulfill(EXPIRED)
  );
  await page.reload();
  await expect(page).toHaveURL(/\/login$/, { timeout: 20_000 });
  expect(auth.refreshes.length).toBeGreaterThan(0);
  expect(auth.logouts.length).toBeGreaterThan(0);
  for (const r of auth.logouts) expect(new URL(r.url()).searchParams.get("scope")).toBe("local");
});

// Inbox 149: every 403 used to sign the person out. A refusal for a role or an owner says nothing about the session.
test("a page refused for the person's role shows its error and the person stays signed in", async ({
  page,
}) => {
  await signIn(page, staff.admin, true);
  const auth = watchAuth(page);
  // a jobseeker's page: the real server refuses staff
  const refusal = page.waitForResponse((r) =>
    r.url().includes("/api/consent/jobseeker-onboarding-consent")
  );
  await page.goto("/onboarding-consent");
  expect((await refusal).status()).toBe(403);
  await expect(page.locator(".ccp-error-message")).toHaveText(
    "Failed to load consent document"
  );
  await expect(page).toHaveURL(/\/onboarding-consent$/);
  await page.goto("/dashboard");
  await expect(page.locator(".dashboard-heading")).toContainText(
    staff.admin.name
  );
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(auth.logouts).toHaveLength(0);
});

test("a 401 still signs the person out, on this device only", async ({
  page,
}) => {
  await signIn(page, staff.admin, true);
  const auth = watchAuth(page);
  await page.route(
    (url) => url.pathname.startsWith("/api/"),
    (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          error: "Phone verification required",
          code: "TWO_FACTOR_REQUIRED",
        }),
      })
  );
  await page.reload();
  await expect(page).toHaveURL(/\/login$/, { timeout: 20_000 });
  expect(auth.logouts.length).toBeGreaterThan(0);
  for (const r of auth.logouts)
    expect(new URL(r.url()).searchParams.get("scope")).toBe("local");
});

// Staff password reset (Godspeed, 2026-12-15, inbox 155): the reset link signs the person in without the phone code, the
// server answers "phone verification required" to the app's first calls, and the page signed them out before they
// could type a new password. On the reset page that answer is expected and the form stays.
test("the password-reset page stays open when the server asks for the phone code", async ({
  page,
}) => {
  await signIn(page, staff.admin, true);
  const auth = watchAuth(page);
  let refused = 0;
  await page.route(
    (url) => url.pathname.startsWith("/api/"),
    (route) => {
      refused += 1;
      return route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          error: "Phone verification required",
          code: "TWO_FACTOR_REQUIRED",
        }),
      });
    }
  );
  await page.goto("/reset-password");
  await expect(page.locator("#password")).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => refused).toBeGreaterThan(0);
  await page.waitForTimeout(3_000);
  await expect(page).toHaveURL(/\/reset-password$/);
  await expect(page.locator("#password")).toBeVisible();
  expect(auth.logouts).toHaveLength(0);
});
