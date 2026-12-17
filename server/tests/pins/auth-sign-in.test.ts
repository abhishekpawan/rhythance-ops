// API pins for the sign-in endpoints (server/src/routes/authSignIn.ts: `login`, `validate-credentials`,
// `complete-2fa`; server/src/routes/authSignInCode.ts: `send-sign-in-code`), recorded on the code as it is (R-10).
// None of them takes a token: they check the email and password themselves. Every seeded account is tried (the eight
// staff roles and the super admin, a jobseeker) plus the four R-10 accounts: a recruiter whose number is pinned in
// app_metadata (and differs from the editable one), a recruiter with no number, an unconfirmed jobseeker and an
// invited recruiter.
//
// Two servers: the default one (the phone code is not enforced, today's demo databases) and the one with the code
// enforced (`twoFactor: true`, the four live portals). The codes are texted to a recorder: the number each text went
// to, and the number each code was checked against, are read from its file (the only code approved is 000000).
import { afterAll, describe, expect, it } from "vitest";
import { inject } from "vitest";
import { AUTH_EXTRA } from "../seed/ids.mjs";
import {
  jobseekerEmails,
  PASSWORD,
  server,
  staffEmails,
  supabase,
} from "../support/api";
import { as, pin } from "./module-helpers";
import {
  pin,
  make,
  recorded,
  remove,
  scrub,
  service,
  type Made,
} from "./auth-helpers";

const LOGIN = "api-auth-login";
const VALIDATE = "api-auth-validate-credentials";
const COMPLETE = "api-auth-complete-2fa";
const CODE = "api-auth-send-sign-in-code";

const GOOD = "000000";
const BAD = "111111";

const ACCOUNTS: Record<string, string> = {
  ...staffEmails,
  jobseeker: jobseekerEmails.sin,
  pinned: AUTH_EXTRA.pinned.email,
  noPhone: AUTH_EXTRA.noPhone.email,
  unconfirmed: AUTH_EXTRA.unconfirmed.email,
  invited: AUTH_EXTRA.invited.email,
};

type Mode = { twoFactor: boolean };
const log = (m: Mode) =>
  m.twoFactor ? inject("twoFactorOutboundLog") : inject("outboundLog");

/** An answer with the session cut down (never the tokens) and the user cut down to what the screen reads. */
function summary(r: { status: number; json: any; text: string }) {
  const j = r.json;
  if (!j || typeof j !== "object") return { status: r.status, text: r.text };
  const { user, session, ...rest } = j;
  return scrub({
    status: r.status,
    body: {
      ...rest,
      ...(user
        ? {
            user: {
              email: user.email,
              email_confirmed: !!user.email_confirmed_at,
              phone: user.phone ?? null,
              user_metadata: user.user_metadata,
              app_metadata: user.app_metadata,
            },
          }
        : {}),
      ...(session
        ? {
            session: {
              keys: Object.keys(session).sort(),
              token_type: session.token_type,
              expires_in: session.expires_in,
            },
          }
        : {}),
    },
  });
}

const post = (path: string, body: unknown, m: Mode) =>
  server(path, { method: "POST", body, twoFactor: m.twoFactor });

/** One call per account, each as a compact answer; also the texts and checks the call made, in order. */
async function perAccount(
  path: string,
  m: Mode,
  extra: (key: string) => Record<string, unknown> = () => ({})
) {
  const out: Record<string, unknown> = {};
  for (const [key, email] of Object.entries(ACCOUNTS)) {
    const from = recorded(log(m)).length;
    const r = await post(path, { email, password: PASSWORD, ...extra(key) }, m);
    out[key] = {
      ...(summary(r) as object),
      outbound: recorded(log(m))
        .slice(from)
        .map((e) => ({ kind: e.kind, to: e.to })),
    };
  }
  return out;
}

describe("POST /api/auth/login", () => {
  it("every account, with the code not enforced and enforced", async () => {
    await pin(
      LOGIN,
      1,
      "not enforced",
      await perAccount("/api/auth/login", { twoFactor: false })
    );
    await pin(
      LOGIN,
      2,
      "enforced",
      await perAccount("/api/auth/login", { twoFactor: true })
    );
  });

  it("missing fields, a wrong password and an address with no account", async () => {
    const out: Record<string, unknown> = {};
    const go = async (name: string, body: unknown) => {
      out[name] = summary(
        await post("/api/auth/login", body, { twoFactor: false })
      );
    };
    await go("no body", {});
    await go("no password", { email: staffEmails.admin });
    await go("no email", { password: PASSWORD });
    await go("wrong password", { email: staffEmails.admin, password: "nope" });
    await go("no such account", {
      email: "nobody.here@example.test",
      password: PASSWORD,
    });
    await go("address in capitals", {
      email: staffEmails.recruiter.toUpperCase(),
      password: PASSWORD,
    });
    await pin(LOGIN, 3, "refusals", out);
  });
});

describe("POST /api/auth/validate-credentials", () => {
  it("every account, not enforced (staff recognised by the address list) and enforced (by the role)", async () => {
    await pin(
      VALIDATE,
      1,
      "not enforced",
      await perAccount("/api/auth/validate-credentials", { twoFactor: false })
    );
    await pin(
      VALIDATE,
      2,
      "enforced",
      await perAccount("/api/auth/validate-credentials", { twoFactor: true })
    );
  });

  it("not enforced, the address list decides who is asked for a code (a jobseeker on the list too)", async () => {
    try {
      const saved = await as("superadmin", "/api/portal-settings", {
        method: "PUT",
        body: {
          values: {
            "access.staffEmailContains":
              "recruiter@example,jobseeker.sin@example",
          },
        },
      });
      expect(saved.status, saved.text).toBe(200);
      const out: Record<string, unknown> = {};
      for (const key of ["recruiter", "bookkeeper", "jobseeker"]) {
        out[key] = summary(
          await post(
            "/api/auth/validate-credentials",
            { email: ACCOUNTS[key], password: PASSWORD },
            { twoFactor: false }
          )
        );
      }
      await pin(VALIDATE, 3, "address list", out);
    } finally {
      await clearAddressList();
    }
  });

  it("missing fields, a wrong password, no account; the unconfirmed one gets its own answer", async () => {
    const out: Record<string, unknown> = {};
    const go = async (name: string, body: unknown) => {
      out[name] = summary(
        await post("/api/auth/validate-credentials", body, { twoFactor: false })
      );
    };
    await go("no body", {});
    await go("wrong password", { email: staffEmails.admin, password: "nope" });
    await go("no such account", {
      email: "nobody.here@example.test",
      password: PASSWORD,
    });
    await go("unconfirmed, wrong password", {
      email: ACCOUNTS.unconfirmed,
      password: "nope",
    });
    await pin(VALIDATE, 4, "refusals", out);
  });
});

const clearAddressList = async () => {
  const r = await supabase(
    "/rest/v1/portal_settings?key=eq.access.staffEmailContains",
    {
      ...service(),
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    }
  );
  expect(r.status, r.text).toBeLessThan(300);
};
afterAll(clearAddressList);

describe("POST /api/auth/complete-2fa", () => {
  it("every account with no code: not enforced it signs staff in as before, enforced it asks for the code", async () => {
    await pin(
      COMPLETE,
      1,
      "no code, not enforced",
      await perAccount("/api/auth/complete-2fa", { twoFactor: false })
    );
    await pin(
      COMPLETE,
      2,
      "no code, enforced",
      await perAccount("/api/auth/complete-2fa", { twoFactor: true })
    );
  });

  it("the right code signs staff in; the code is checked against the number on file (the pinned one, not the profile's)", async () => {
    const m = { twoFactor: true };
    await pin(
      COMPLETE,
      3,
      "right code, enforced",
      await perAccount("/api/auth/complete-2fa", m, () => ({ code: GOOD }))
    );
    await pin(
      COMPLETE,
      4,
      "wrong code, enforced",
      await perAccount("/api/auth/complete-2fa", m, () => ({ code: BAD }))
    );
    await pin(
      COMPLETE,
      5,
      "right code, not enforced",
      await perAccount("/api/auth/complete-2fa", { twoFactor: false }, () => ({
        code: GOOD,
      }))
    );
  });

  it("a wrong password, missing fields", async () => {
    const out: Record<string, unknown> = {};
    const go = async (name: string, body: unknown) => {
      out[name] = summary(
        await post("/api/auth/complete-2fa", body, { twoFactor: true })
      );
    };
    await go("no body", {});
    await go("wrong password", {
      email: staffEmails.admin,
      password: "nope",
      code: GOOD,
    });
    await go("no such account", {
      email: "nobody.here@example.test",
      password: PASSWORD,
      code: GOOD,
    });
    await pin(COMPLETE, 6, "refusals", out);
  });

  it("the session it records is the only one the API accepts for that account", async () => {
    const r = await post(
      "/api/auth/complete-2fa",
      { email: staffEmails.sales, password: PASSWORD, code: GOOD },
      { twoFactor: true }
    );
    expect(r.status).toBe(200);
    const token = r.json.session.access_token as string;
    const ok = await server("/api/auth/me", { token, twoFactor: true });
    const password = await supabase("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: staffEmails.sales, password: PASSWORD },
    });
    const other = await server("/api/auth/me", {
      token: password.json.access_token,
      twoFactor: true,
    });
    await pin(COMPLETE, 7, "which session is accepted", {
      afterTheCode: ok.status,
      aPasswordOnlySessionOfTheSamePerson: {
        status: other.status,
        answer: other.json,
      },
    });
  });
});

describe("POST /api/auth/send-sign-in-code", () => {
  it("every account: the text goes to the number on file (pinned first), never to one the caller names", async () => {
    await pin(
      CODE,
      1,
      "not enforced",
      await perAccount(
        "/api/auth/send-sign-in-code",
        { twoFactor: false },
        () => ({ phoneNumber: "+15555559999" })
      )
    );
    await pin(
      CODE,
      2,
      "enforced",
      await perAccount(
        "/api/auth/send-sign-in-code",
        { twoFactor: true },
        () => ({ phoneNumber: "+15555559999" })
      )
    );
  });

  it("missing fields and wrong passwords send nothing", async () => {
    const m = { twoFactor: true };
    const from = recorded(log(m)).length;
    const out: Record<string, unknown> = {};
    const go = async (name: string, body: unknown) => {
      out[name] = summary(await post("/api/auth/send-sign-in-code", body, m));
    };
    await go("no body", {});
    await go("no password", { email: staffEmails.recruiter });
    await go("wrong password", {
      email: staffEmails.recruiter,
      password: "nope",
    });
    await go("no such account", {
      email: "nobody.here@example.test",
      password: PASSWORD,
    });
    await pin(CODE, 3, "refusals", out);
    expect(recorded(log(m)).length).toBe(from);
  });

  it("an account over its hourly limit gets 429 and no text", async () => {
    const fresh: Made = await make({
      label: "pin.codelimit",
      type: "recruiter",
      pinnedPhone: "+15555550351",
    });
    try {
      const m = { twoFactor: true };
      const answers: unknown[] = [];
      for (let i = 0; i < 9; i++) {
        const r = await post(
          "/api/auth/send-sign-in-code",
          { email: fresh.email, password: PASSWORD },
          m
        );
        answers.push({ status: r.status, code: r.json?.code ?? null });
      }
      const texts = recorded(log(m)).filter(
        (e) => e.kind === "sms" && e.to === "+15555550351"
      ).length;
      await pin(CODE, 4, "account limit", { answers, texts });
    } finally {
      await remove(fresh);
    }
  });
});

describe("the number a sign-in code goes to when the person can edit it", () => {
  it("a staff account with no pinned number is refused whatever number it put in its own profile (no text, no session); a pinned account is texted at the pinned number (inbox 169)", async () => {
    const m = { twoFactor: true };
    const out: Record<string, unknown> = {};
    for (const [label, pinnedPhone] of [
      ["no pinned number", undefined],
      ["a pinned number", "+15555550373"],
    ] as const) {
      const acc = await make({
        label: `pin.edit.phone.${pinnedPhone ? "pinned" : "bare"}`,
        type: "recruiter",
        profilePhone: "+15555550371",
        pinnedPhone,
      });
      try {
        // the person's own session edits their own profile (the auth service allows it for everyone)
        const edit = await supabase("/auth/v1/user", {
          token: await acc.token(),
          method: "PUT",
          body: { data: { phoneNumber: "+15555550372" } },
        });
        const from = recorded(log(m)).length;
        const sent = await post(
          "/api/auth/send-sign-in-code",
          { email: acc.email, password: PASSWORD },
          m
        );
        const done = await post(
          "/api/auth/complete-2fa",
          { email: acc.email, password: PASSWORD, code: GOOD },
          m
        );
        const me = done.json?.session
          ? await server("/api/auth/me", {
              token: done.json.session.access_token,
              twoFactor: true,
            })
          : undefined;
        if (!pinnedPhone) {
          expect(sent.json.code).toBe("NO_2FA_PHONE");
          expect(done.json.code).toBe("NO_2FA_PHONE");
          expect(
            recorded(log(m))
              .slice(from)
              .filter((e) => e.to === "+15555550372")
          ).toEqual([]);
        }
        out[label] = {
          edit: edit.status,
          sendCode: sent.status,
          outbound: recorded(log(m))
            .slice(from)
            .map((e) => ({ kind: e.kind, to: e.to })),
          completeWithTheCode: done.status,
          meWithThatSession: me?.status ?? null,
        };
      } finally {
        await remove(acc);
      }
    }
    await pin(CODE, 5, "number edited by the person", out);
  });
});
