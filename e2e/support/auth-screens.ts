// Helpers for the Auth and users journeys (R-10): accounts a journey makes for itself (fixed address prefix, removed
// after each test), the auth service's own links (recovery, invitation) without any mail, the requests the screens send,
// and the user table as text.
//
// The expected request bodies and answers are written by hand in the specs (never copied from a run).
import { expect, type Page, type Request } from "@playwright/test";
import { localStack } from "../../server/tests/support/stack.mjs";
import { PASSWORD, SMS_CODE } from "./accounts";

const stack = localStack();

const authAdmin = (method: string, path: string, body?: unknown) =>
  fetch(`${stack.apiUrl}/auth/v1/admin${path}`, {
    method,
    headers: {
      apikey: stack.serviceKey,
      Authorization: `Bearer ${stack.serviceKey}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

/** Every address a journey makes starts with this: the sweep removes exactly these accounts. */
export const JOURNEY = "journey.";

export interface MadeAccount {
  id: string;
  email: string;
  name: string;
}

export async function makeAccount(o: {
  tag: string;
  type: "admin" | "recruiter" | "jobseeker";
  name: string;
  roles?: string[];
  confirmed?: boolean;
  userMetadata?: Record<string, unknown>;
}): Promise<MadeAccount> {
  const email = `${JOURNEY}${o.tag}@example.test`;
  const roles = o.roles ?? (o.type === "recruiter" ? ["recruiter"] : []);
  const r = await authAdmin("POST", "/users", {
    email,
    password: PASSWORD,
    email_confirm: o.confirmed ?? true,
    app_metadata: { user_type: o.type, user_role: roles },
    user_metadata: {
      name: o.name,
      user_type: o.type,
      user_role: roles,
      ...o.userMetadata,
    },
  });
  const j = await r.json();
  expect(r.status, JSON.stringify(j)).toBeLessThan(300);
  return { id: j.id, email, name: o.name };
}

/**
 * A recruiter invited the way the portal invites one: through the auth service's own invitation call, so the account
 * carries `invited_at` (only such an account may pin its first phone number, inbox 169). The mail has nowhere to go
 * here; the link's session is stood in for by a password, so a journey can sign the account in.
 */
export async function makeInvitedAccount(o: {
  tag: string;
  name: string;
}): Promise<MadeAccount> {
  const email = `${JOURNEY}${o.tag}@example.test`;
  const invite = await fetch(`${stack.apiUrl}/auth/v1/invite`, {
    method: "POST",
    headers: {
      apikey: stack.serviceKey,
      Authorization: `Bearer ${stack.serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      data: {
        name: o.name,
        user_type: "recruiter",
        user_role: ["recruiter"],
        onboarding_complete: false,
        phone_verified: false,
      },
    }),
  });
  const invited = await invite.json();
  expect(invite.status, JSON.stringify(invited)).toBeLessThan(300);
  const r = await authAdmin("PUT", `/users/${invited.id}`, {
    password: PASSWORD,
    email_confirm: true,
    app_metadata: { user_type: "recruiter", user_role: ["recruiter"] },
  });
  const j = await r.json();
  expect(r.status, JSON.stringify(j)).toBeLessThan(300);
  return { id: invited.id, email, name: o.name };
}

/** Removes every account a journey made (and the one a sign-up journey made, by address). */
export async function sweepAccounts(...extraEmails: string[]) {
  const r = await authAdmin("GET", "/users?per_page=1000");
  const { users } = await r.json();
  for (const u of users as Array<{ id: string; email: string }>) {
    if (u.email?.startsWith(JOURNEY) || extraEmails.includes(u.email)) {
      await authAdmin("DELETE", `/users/${u.id}`);
    }
  }
}

/** The account as the auth service stores it. */
export async function storedAccount(id: string) {
  const r = await authAdmin("GET", `/users/${id}`);
  expect(r.status).toBe(200);
  return r.json();
}

export async function accountByEmail(email: string) {
  const r = await authAdmin("GET", "/users?per_page=1000");
  const { users } = await r.json();
  return (users as Array<Record<string, any>>).find((u) => u.email === email);
}

/**
 * A recovery link for an account without any mail: the token hash the reset page takes in its address
 * (`/reset-password?token=<hash>&type=recovery`).
 */
export async function recoveryToken(email: string) {
  const r = await authAdmin("POST", "/generate_link", {
    type: "recovery",
    email,
  });
  const j = await r.json();
  expect(r.status, JSON.stringify(j)).toBe(200);
  return j.hashed_token as string;
}

/** A session of the account from its password: the two tokens an invitation link carries in its address. */
export async function sessionTokens(email: string, password = PASSWORD) {
  const r = await fetch(`${stack.apiUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: stack.anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const j = await r.json();
  expect(r.status, JSON.stringify(j)).toBe(200);
  return {
    access: j.access_token as string,
    refresh: j.refresh_token as string,
  };
}

export interface Calls {
  /** every request to /api/users and /api/auth the page sent, in order */
  all: Request[];
  of(method: string, path: RegExp): Request[];
}

export function watchCalls(page: Page): Calls {
  const all: Request[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (/^\/api\/(users|auth)\b/.test(u.pathname)) all.push(r);
  });
  return {
    all,
    of: (method, path) =>
      all.filter(
        (r) => r.method() === method && path.test(new URL(r.url()).pathname)
      ),
  };
}

export const bodyOf = (r: Request) => r.postDataJSON() as Record<string, any>;

/**
 * The All Users table without its two date columns (created and last sign-in change on every run): header cells,
 * then one line per row, cells joined by " | ".
 */
export async function usersTable(page: Page) {
  const real = page.locator(".common-table tbody tr:not(.skeleton-row)");
  await expect(page.locator(".skeleton-row")).toHaveCount(0);
  await expect(real.first()).toBeVisible();
  const lines = await page.locator(".common-table").evaluate((table) => {
    const squash = (s: string) => s.replace(/\s+/g, " ").trim();
    const cells = (row: Element, sel: string) =>
      Array.from(row.querySelectorAll(sel))
        .slice(0, 6)
        .map((c) => squash((c as HTMLElement).innerText));
    const head = Array.from(table.querySelectorAll("thead th")).map((th) =>
      squash(
        (th.querySelector(".column-title") as HTMLElement | null)?.innerText ??
          (th as HTMLElement).innerText
      )
    );
    return [
      `HEADER: ${head.slice(0, 6).join(" | ")}`,
      ...Array.from(table.querySelectorAll("tbody tr")).map(
        (tr) => `ROW: ${cells(tr, "td").join(" | ")}`
      ),
    ];
  });
  return lines.join("\n") + "\n";
}

/**
 * The phone number box of the sign-up and complete sign-up pages: choose Canada (it starts on India), type a number in
 * the reserved fictional range (416 555 01xx), ask for the code and enter the one the stand-in approves (000000).
 */
export async function verifyPhone(
  page: Page,
  number: string,
  words: { verifyPhone: string; verifyCode: string }
) {
  await page.locator("select.PhoneInputCountrySelect").selectOption("CA");
  await page.locator("input.PhoneInputInput").fill(number);
  await page.getByRole("button", { name: words.verifyPhone }).click();
  await page.locator("input.otp-input").fill(SMS_CODE);
  await page.getByRole("button", { name: words.verifyCode }).click();
  await expect(page.locator(".success-message").first()).toBeVisible();
}
