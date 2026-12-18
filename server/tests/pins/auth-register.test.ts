// API pins for the public account endpoints of /api/auth (server/src/routes/auth.ts, R-10): sign-up (`register`),
// `check-email`, `check-phone`, `reset-password`, `resend-verification` and `logout`. None of them asks for a
// token. Recorded on the code as it is; a snapshot that changes is a change in behaviour.
//
// Nothing reaches a person: the local auth service has no mail server (a reset or resend that needs one answers with
// its error, which is pinned), and SendGrid and Twilio are recorders (the test checks that none of these calls wrote
// a message).
//
// Security rows found while writing these pins are in `ops/inbox.md` (R-10): the pins show the behaviour as it is.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { server, stack, supabase } from "../support/api";
import { as, matrix, outboundLines, ROLES, type Role } from "./module-helpers";
import {
  pin,
  findByEmail,
  make,
  pinReply,
  readAccount,
  remove,
  removeByEmail,
  type Made,
} from "./auth-helpers";

const DIR = "api-auth-register";
const CHECKS = "api-auth-checks";
const MAIL = "api-auth-mail";

const SIGNUPS = [
  "pin.signup@example.test",
  "pin.signup.again@example.test",
  "pin.staff@example.staff",
  "pin.lookalike@example.staff.lookalike.test",
  "pin.excluded@example.staff",
  "pin.claims@example.test",
  "pin.badphone@example.test",
  "pin.shortpass@example.test",
];

const service = () => ({
  token: stack().serviceKey,
  key: stack().serviceKey,
});

const putSettings = (values: Record<string, string>) =>
  as("superadmin", "/api/portal-settings", {
    method: "PUT",
    body: { values },
  });

const clearSettings = async () => {
  for (const key of [
    "access.staffEmailContains",
    "access.staffEmailExcluded",
  ]) {
    const r = await supabase(`/rest/v1/portal_settings?key=eq.${key}`, {
      ...service(),
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    });
    expect(r.status, r.text).toBeLessThan(300);
  }
};

const register = (body: unknown) =>
  server("/api/auth/register", { method: "POST", body });

const stored = async (email: string) => {
  const u = await findByEmail(email);
  if (!u) return null;
  const full = await readAccount(u.id);
  return {
    email: full.email,
    phone: full.phone,
    email_confirmed: !!full.email_confirmed_at,
    app_metadata: full.app_metadata,
    user_metadata: full.user_metadata,
  };
};

let unconfirmed: Made;
let taken: Made;
beforeAll(async () => {
  await removeByEmail(...SIGNUPS);
  await clearSettings();
  taken = await make({
    label: "pin.taken",
    type: "jobseeker",
    profilePhone: "+15555550302",
  });
  unconfirmed = await make({
    label: "pin.unconfirmed",
    type: "jobseeker",
    confirmed: false,
  });
});
afterAll(async () => {
  await clearSettings();
  await removeByEmail(...SIGNUPS);
  await remove(taken, unconfirmed);
});

describe("POST /api/auth/register", () => {
  it("refuses a body with no email or no password (400)", async () => {
    await pinReply(DIR, 1, "empty body", await register({}));
    await pinReply(DIR, 2, "email only", await register({ email: SIGNUPS[0] }));
    await pinReply(
      DIR,
      3,
      "password only",
      await register({ password: "Test-Passw0rd!" })
    );
    expect(await findByEmail(SIGNUPS[0])).toBeUndefined();
  });

  it("makes a jobseeker account with no token: the stored role, the number and the answer", async () => {
    const before = outboundLines().length;
    const r = await register({
      email: SIGNUPS[0],
      password: "Test-Passw0rd!",
      name: "Pin Signup",
      phoneNumber: "555 555 0301",
    });
    await pinReply(DIR, 4, "jobseeker sign-up", r);
    await pin(DIR, 5, "jobseeker sign-up stored", await stored(SIGNUPS[0]));
    // no SendGrid or Twilio message: the confirmation mail belongs to the auth service
    expect(outboundLines().length).toBe(before);
  });

  it("the same address again, and a short password, are refused", async () => {
    await pinReply(
      DIR,
      6,
      "same address again",
      await register({
        email: SIGNUPS[0],
        password: "Test-Passw0rd!",
        name: "Pin Signup",
      })
    );
    await pinReply(
      DIR,
      7,
      "short password",
      await register({ email: SIGNUPS[7], password: "a", name: "Short" })
    );
    expect(await findByEmail(SIGNUPS[7])).toBeUndefined();
  });

  it("a body that names a role, user type or hierarchy gets none of them", async () => {
    const r = await register({
      email: SIGNUPS[5],
      password: "Test-Passw0rd!",
      name: "Pin Claims",
      user_type: "admin",
      userType: "admin",
      user_role: ["recruiter_director"],
      roles: ["admin"],
      app_metadata: { user_type: "admin" },
      user_metadata: { user_type: "admin" },
      hierarchy: { manager_id: "00000000-0000-4000-8000-000000000001" },
    });
    await pinReply(DIR, 8, "role claims in the body", r);
    await pin(DIR, 9, "role claims stored", await stored(SIGNUPS[5]));
  });

  it("a number that is not a phone number is refused (400) and no account is made (inbox 171)", async () => {
    const r = await register({
      email: SIGNUPS[6],
      password: "Test-Passw0rd!",
      name: "Pin Badphone",
      phoneNumber: "abc",
    });
    await pinReply(DIR, 10, "phone that is not a number", r);
    await pin(
      DIR,
      11,
      "phone that is not a number stored",
      await stored(SIGNUPS[6])
    );
    expect(r.status).toBe(400);
  });

  it("a company address signs up as a recruiter; a look-alike or excluded address is a jobseeker", async () => {
    try {
      const saved = await putSettings({
        "access.staffEmailContains": "@example.staff$",
        "access.staffEmailExcluded": SIGNUPS[4],
      });
      expect(saved.status, saved.text).toBe(200);
      await pinReply(
        DIR,
        12,
        "staff address",
        await register({
          email: SIGNUPS[2],
          password: "Test-Passw0rd!",
          name: "Pin Staff",
          phoneNumber: "+15555550303",
        })
      );
      await pin(DIR, 13, "staff address stored", await stored(SIGNUPS[2]));
      // "@example.staff" is inside "@example.staff.lookalike.test": an address on a domain the company does not own
      await pinReply(
        DIR,
        14,
        "look-alike address",
        await register({
          email: SIGNUPS[3],
          password: "Test-Passw0rd!",
          name: "Pin Lookalike",
          phoneNumber: "+15555550304",
        })
      );
      await pin(DIR, 15, "look-alike address stored", await stored(SIGNUPS[3]));
      // the excluded list wins
      await pinReply(
        DIR,
        16,
        "excluded address",
        await register({
          email: SIGNUPS[4],
          password: "Test-Passw0rd!",
          name: "Pin Excluded",
        })
      );
      await pin(DIR, 17, "excluded address stored", await stored(SIGNUPS[4]));
      const staff = await stored(SIGNUPS[2]);
      expect(staff?.app_metadata.user_type).toBe("recruiter");
      expect(staff?.app_metadata.user_role).toEqual(["recruiter"]);
      expect(staff?.app_metadata.twofa_phone).toBe("+15555550303");
      for (const address of [SIGNUPS[3], SIGNUPS[4]]) {
        const account = await stored(address);
        expect(account?.app_metadata.user_type, address).toBe("jobseeker");
        expect(account?.app_metadata.user_role, address).toEqual([]);
        expect(account?.app_metadata.twofa_phone, address).toBeUndefined();
      }
    } finally {
      await clearSettings();
    }
  });
});

const EMAIL_CHECK = "/api/auth/check-email";
const PHONE_CHECK = "/api/auth/check-phone";

describe("GET /api/auth/check-email and check-phone", () => {
  it("answer anyone, signed in or not, for any address or number: free or taken, never the account (inbox 171)", async () => {
    const out: Record<string, unknown> = {};
    const ask = async (name: string, path: string, who: Role | "anon") => {
      const r =
        who === "anon"
          ? await server(path)
          : await as(who, path, { method: "GET" });
      out[name] = { status: r.status, answer: r.json ?? r.text };
    };
    await ask(
      "seeded admin, no token",
      `${EMAIL_CHECK}?email=admin@example.test`,
      "anon"
    );
    await ask(
      "seeded admin, jobseeker token",
      `${EMAIL_CHECK}?email=admin@example.test`,
      "jobseeker"
    );
    await ask(
      "seeded admin, recruiter token",
      `${EMAIL_CHECK}?email=admin@example.test`,
      "recruiter"
    );
    await ask(
      "same address in capitals with spaces",
      `${EMAIL_CHECK}?email=%20ADMIN@Example.Test%20`,
      "anon"
    );
    await ask(
      "free address",
      `${EMAIL_CHECK}?email=nobody.here@example.test`,
      "anon"
    );
    await ask("no email", EMAIL_CHECK, "anon");
    await ask(
      "email twice",
      `${EMAIL_CHECK}?email=a@example.test&email=b@example.test`,
      "anon"
    );
    await ask("a number taken", `${PHONE_CHECK}?phone=%2B15555550302`, "anon");
    await ask(
      "a number taken, written without the plus",
      `${PHONE_CHECK}?phone=15555550302`,
      "anon"
    );
    await ask("a number free", `${PHONE_CHECK}?phone=%2B15555550399`, "anon");
    await ask("no number", PHONE_CHECK, "anon");
    await pin(CHECKS, 1, "answers", out);
    // yes or no only: the account is never named
    expect(JSON.stringify(out)).not.toContain("existingUserId");
    // a number is the same number written with or without the plus, with spaces or dashes
    const taken = (n: string) => out[n] as { answer: { available: boolean } };
    expect(taken("a number taken").answer.available).toBe(false);
    expect(
      taken("a number taken, written without the plus").answer.available
    ).toBe(false);
    for (const written of [
      "15555550302",
      "%2B1%20555%20555%200302",
      "%2B1-555-555-0302",
    ]) {
      const r = await server(`${PHONE_CHECK}?phone=${written}`);
      expect(r.json, written).toEqual({
        available: false,
        phone: "+15555550302",
      });
    }
    // every role gets the same answer for a given address: nothing is role-specific
    const m = await matrix(`${EMAIL_CHECK}?email=admin@example.test`, ROLES);
    expect(m.refused).toEqual({});
  });
});

describe("POST /api/auth/reset-password and resend-verification", () => {
  it("a reset or a resend sends nothing through SendGrid or Twilio; the answers", async () => {
    const before = outboundLines().length;
    const out: Record<string, unknown> = {};
    const go = async (name: string, path: string, body: unknown) => {
      const r = await server(path, { method: "POST", body });
      out[name] = { status: r.status, answer: r.json ?? r.text };
    };
    await go("reset: no email", "/api/auth/reset-password", {});
    await go(
      "reset: an address that has an account",
      "/api/auth/reset-password",
      {
        email: taken.email,
      }
    );
    await go("reset: an address with no account", "/api/auth/reset-password", {
      email: "nobody.here@example.test",
    });
    await go("resend: no email", "/api/auth/resend-verification", {});
    await go("resend: a confirmed account", "/api/auth/resend-verification", {
      email: taken.email,
    });
    await go(
      "resend: an unconfirmed account",
      "/api/auth/resend-verification",
      {
        email: unconfirmed.email,
      }
    );
    await go(
      "resend: an address with no account",
      "/api/auth/resend-verification",
      {
        email: "nobody.here@example.test",
      }
    );
    await pin(MAIL, 1, "reset and resend", out);
    expect(outboundLines().length).toBe(before);
  });
});

describe("POST /api/auth/logout", () => {
  it("answers with no token and with a token, and ends no one's session", async () => {
    const out: Record<string, unknown> = {};
    const anon = await server("/api/auth/logout", { method: "POST" });
    out["no token"] = { status: anon.status, answer: anon.json ?? anon.text };
    for (const role of ["admin", "jobseeker"] as const) {
      const r = await as(role, "/api/auth/logout", { method: "POST" });
      out[role] = { status: r.status, answer: r.json ?? r.text };
    }
    await pin(DIR, 18, "logout", out);
    // the token of the seeded admin still works afterwards
    const me = await as("admin", "/api/auth/me");
    expect(me.status).toBe(200);
  });
});
