// A person whose email was never confirmed gets the "verify your email" answer (200, emailVerified false) from
// /api/auth/validate-credentials, so the screen can offer to resend the email. It used to answer "We could not sign
// you in" (SIGN_IN_FAILED) when the account was not among the first 50 of the auth service's list (inbox 40) or when
// the email was typed in other letter case than it is stored (GD Workforce, aman@godspeedxp.com, 2026-12-09).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PASSWORD, server, stack, supabase } from "../support/api";

const service = () => ({ token: stack().serviceKey, key: stack().serviceKey });
const STAMP = Date.now();
const FILLERS = 55; // with the seeded accounts, well past the first page of 50
const UNCONFIRMED = `unconfirmed.${STAMP}@example.test`;
const ids: string[] = [];

async function create(email: string, confirmed: boolean) {
  const r = await supabase("/auth/v1/admin/users", {
    ...service(),
    method: "POST",
    body: { email, password: PASSWORD, email_confirm: confirmed },
  });
  expect(r.status, r.text).toBeLessThan(300);
  ids.push(r.json.id);
}

beforeAll(async () => {
  // Fillers first and the unconfirmed account last: it is the newest, so it is on the last page whichever way
  // the service orders its list.
  for (let n = 0; n < FILLERS; n += 11) {
    await Promise.all(
      Array.from({ length: Math.min(11, FILLERS - n) }, (_, k) =>
        create(`filler.${STAMP}.${n + k}@example.test`, true)
      )
    );
  }
  await create(UNCONFIRMED, false);
}, 120_000);

afterAll(async () => {
  for (const id of ids) {
    await supabase(`/auth/v1/admin/users/${id}`, {
      ...service(),
      method: "DELETE",
    });
  }
}, 120_000);

const validate = (email: string, password = PASSWORD) =>
  server("/api/auth/validate-credentials", {
    method: "POST",
    body: { email, password },
  });

describe("email never confirmed", () => {
  it("is past the first 50 accounts in this test", async () => {
    const r = await supabase("/auth/v1/admin/users?per_page=1000", service());
    expect(r.json.users.length).toBeGreaterThan(50);
  });

  it("the email as stored: 200, emailVerified false", async () => {
    const r = await validate(UNCONFIRMED);
    expect(r.status).toBe(200);
    expect(r.json.emailVerified).toBe(false);
    expect(r.json.email).toBe(UNCONFIRMED);
  });

  it("the email in other letter case: the same answer, not SIGN_IN_FAILED", async () => {
    const typed = UNCONFIRMED.replace(/^./, (c) => c.toUpperCase());
    expect(typed).not.toBe(UNCONFIRMED);
    const r = await validate(typed);
    expect(r.status).toBe(200);
    expect(r.json.emailVerified).toBe(false);
    expect(r.json.code).toBeUndefined();
  });

  it("a wrong password is still 401 INVALID_CREDENTIALS (nothing about the account leaks)", async () => {
    const r = await validate(UNCONFIRMED, "not-the-password");
    expect(r.status).toBe(401);
    expect(r.json.code).toBe("INVALID_CREDENTIALS");
  });
});
