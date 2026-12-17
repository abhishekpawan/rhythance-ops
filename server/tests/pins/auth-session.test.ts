// API pins for the signed-in account endpoints of /api/auth (server/src/routes/auth.ts, R-10): `me`,
// `update-password`, `complete-onboarding`, `send-confirmation-welcome` and `first-login-reminder`.
//
// Who may call what, worked out from the routes: `me`, `send-confirmation-welcome` and `first-login-reminder` any
// signed-in account (the two mails only act for a jobseeker); `complete-onboarding` only an invited staff account that
// has not onboarded and has no pinned number (403 for everyone else, a jobseeker included), and only for a number a code
// was entered for (DEV-14, inbox 169); `update-password` takes any valid token and checks it itself (no middleware), a
// staff session also needs its phone code (DEV-14, inbox 171). Each test makes its own accounts (fixed addresses) so the
// seeded ones are never changed.
//
// SendGrid is a recorder: the two mails are read from its file, never sent.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PASSWORD, server, supabase } from "../support/api";
import { as, noTokenAnswers, ROLES, STAFF_ROLES } from "./module-helpers";
import { makeInvited } from "../support/invited";
import {
  pin,
  make,
  newLines,
  outboundLines,
  pinReply,
  readAccount,
  remove,
  scrub,
  type Made,
} from "./auth-helpers";

const ME = "api-auth-me";
const PW = "api-auth-update-password";
const ONB = "api-auth-complete-onboarding";
const MAILS = "api-auth-welcome-mails";

const made: Made[] = [];
const mk = async (...a: Parameters<typeof make>) => {
  const m = await make(...a);
  made.push(m);
  return m;
};
afterAll(async () => {
  await remove(...made);
});

describe("GET /api/auth/me", () => {
  it("answers every signed-in account with its own user (role fields from app_metadata), 401 and 403 otherwise", async () => {
    const out: Record<string, unknown> = {};
    for (const role of ROLES) {
      const r = await as(role, "/api/auth/me");
      const u = r.json?.user;
      out[role] = {
        status: r.status,
        user: u && {
          email: u.email,
          user_metadata: u.user_metadata,
          app_metadata: u.app_metadata,
        },
      };
    }
    await pin(ME, 1, "every role", out);
    await pin(
      ME,
      2,
      "the whole user of the admin",
      scrub((await as("admin", "/api/auth/me")).json)
    );
    await pin(
      ME,
      3,
      "no token and a bad token",
      await noTokenAnswers("/api/auth/me")
    );
  });

  it("a jobseeker who edits their own user_metadata is still shown as a jobseeker", async () => {
    const js = await mk({ label: "pin.me.liar", type: "jobseeker" });
    const token = await js.token();
    const edit = await supabase("/auth/v1/user", {
      token,
      method: "PUT",
      body: { data: { user_type: "admin", user_role: ["admin"] } },
    });
    expect(edit.status, edit.text).toBe(200);
    const me = await server("/api/auth/me", { token: await js.token() });
    await pin(ME, 4, "edited metadata", {
      status: me.status,
      user_metadata: {
        user_type: me.json.user.user_metadata.user_type,
        user_role: me.json.user.user_metadata.user_role,
      },
    });
  });
});

const updatePassword = (body: unknown, token?: string) =>
  server("/api/auth/update-password", { method: "POST", body, token });

describe("POST /api/auth/update-password", () => {
  it("needs a password and a token; a valid token sets that account's own password", async () => {
    const a = await mk({ label: "pin.pw.a", type: "jobseeker" });
    const b = await mk({ label: "pin.pw.b", type: "jobseeker" });
    const tokenA = await a.token();
    await pinReply(PW, 1, "no password", await updatePassword({}, tokenA));
    await pinReply(
      PW,
      2,
      "no token",
      await updatePassword({ password: "Another-Passw0rd!" })
    );
    await pinReply(
      PW,
      3,
      "a bad token",
      await updatePassword({ password: "Another-Passw0rd!" }, "not-a-token")
    );
    // a body that names another account changes nothing but the caller's own password
    await pinReply(
      PW,
      4,
      "own password, a body naming another account",
      await updatePassword(
        { password: "Another-Passw0rd!", userId: b.id, email: b.email },
        tokenA
      )
    );
    const signedInA = await supabase("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: a.email, password: "Another-Passw0rd!" },
    });
    const signedInB = await supabase("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: b.email, password: PASSWORD },
    });
    await pin(PW, 5, "who can sign in afterwards", {
      callerWithNewPassword: signedInA.status,
      otherAccountWithItsOldPassword: signedInB.status,
    });
  });

  it("a staff session that has not entered the phone code cannot set its password, one that has can (inbox 171)", async () => {
    const staff = await mk({
      label: "pin.pw.staff",
      type: "recruiter",
      pinnedPhone: "+15555550321",
    });
    // this token came from the password alone: on the enforcing server every other staff call refuses it
    const token = await staff.token();
    const other = await server("/api/auth/me", { token, twoFactor: true });
    const r = await server("/api/auth/update-password", {
      method: "POST",
      token,
      body: { password: "Another-Passw0rd!" },
      twoFactor: true,
    });
    const stillOld = await supabase("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: staff.email, password: PASSWORD },
    });
    await pin(PW, 6, "staff session without the phone code", {
      me: { status: other.status, answer: other.json },
      updatePassword: { status: r.status, answer: r.json },
      oldPasswordStillSignsIn: stillOld.status,
    });
    // with the phone code (complete-2fa) the same account may set its password
    const withCode = await server("/api/auth/complete-2fa", {
      method: "POST",
      twoFactor: true,
      body: { email: staff.email, password: PASSWORD, code: "000000" },
    });
    expect(withCode.status, withCode.text).toBe(200);
    const ok = await server("/api/auth/update-password", {
      method: "POST",
      token: withCode.json.session.access_token,
      body: { password: "Another-Passw0rd!" },
      twoFactor: true,
    });
    const nowNew = await supabase("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: staff.email, password: "Another-Passw0rd!" },
    });
    await pin(PW, 7, "staff session with the phone code", {
      updatePassword: { status: ok.status, answer: ok.json },
      newPasswordSignsIn: nowNew.status,
    });
  });
});

describe("POST /api/auth/complete-onboarding", () => {
  const GOOD = "000000";
  const verify = (
    token: string,
    id: string,
    phoneNumber: string,
    code = GOOD,
    twoFactor = false
  ) =>
    server("/api/auth/verify-otp", {
      method: "POST",
      token,
      twoFactor,
      body: { phoneNumber, code, userId: id },
    });
  const onboard = (token: string, body: unknown, twoFactor = false) =>
    server("/api/auth/complete-onboarding", {
      method: "POST",
      token,
      twoFactor,
      body,
    });
  const mkInvited = async (label: string) => {
    const m = await makeInvited(label);
    made.push(m);
    return m;
  };
  const pick = (a: any) => ({
    phone: a.phone ?? null,
    onboarding_complete: a.user_metadata.onboarding_complete ?? null,
    phone_verified: a.user_metadata.phone_verified ?? null,
    phoneNumber: a.user_metadata.phoneNumber ?? null,
    twofa_phone: a.app_metadata.twofa_phone ?? null,
    verified_phone: a.app_metadata.verified_phone ?? null,
  });

  it("an invited recruiter proves the number with a code, then sets password and number: the number is pinned (inbox 169)", async () => {
    const inv = await mkInvited("pin.onb.invited");
    const token = await inv.token();
    const started = await readAccount(inv.id);
    const proof = await verify(token, inv.id, "+1 555 555 0331");
    const proven = await readAccount(inv.id);
    const r = await onboard(token, {
      password: "Onboarded-Passw0rd!",
      phoneNumber: "+1 555 555 0331",
    });
    const after = await readAccount(inv.id);
    const signedIn = await supabase("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: inv.email, password: "Onboarded-Passw0rd!" },
    });
    await pin(ONB, 1, "an invited recruiter", {
      invitedByTheAuthService: !!started.invited_at,
      beforeTheProof: pick(started),
      proof: { status: proof.status, answer: proof.json },
      afterTheProof: pick(proven),
      completeOnboarding: { status: r.status, answer: r.json },
      stored: pick(after),
      signInWithTheNewPassword: signedIn.status,
    });
  });

  it("an account that is not an invited one still to onboard is refused (403) and nothing changes: a pinned number, a staff account made another way", async () => {
    const pinned = await mk({
      label: "pin.onb.pinned",
      type: "recruiter",
      pinnedPhone: "+15555550341",
      profilePhone: "+15555550342",
    });
    const r1 = await onboard(await pinned.token(), {
      phoneNumber: "+15555550343",
    });
    const a1 = await readAccount(pinned.id);
    const bare = await mk({
      label: "pin.onb.bare",
      type: "recruiter",
      userMetadata: { onboarding_complete: false },
    });
    const r2 = await onboard(await bare.token(), {
      password: "Onboarded-Passw0rd!",
      phoneNumber: "+15555550344",
    });
    const a2 = await readAccount(bare.id);
    const old = await supabase("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: bare.email, password: PASSWORD },
    });
    await pin(ONB, 2, "refused: a pinned number, no invitation", {
      pinnedAccountSendsAnotherNumber: {
        status: r1.status,
        answer: r1.json,
        stored: pick(a1),
      },
      staffAccountMadeAnotherWay: {
        status: r2.status,
        answer: r2.json,
        stored: pick(a2),
        oldPasswordStillSignsIn: old.status,
      },
    });
  });

  it("an invited recruiter is refused without a number, with text that is not a number, with a number no code was entered for and with another number than the proven one", async () => {
    const inv = await mkInvited("pin.onb.invited.bodies");
    const token = await inv.token();
    const out: Record<string, unknown> = {};
    const tryBody = async (name: string, body: unknown) => {
      const r = await onboard(token, body);
      out[name] = {
        status: r.status,
        answer: r.json,
        stored: pick(await readAccount(inv.id)),
      };
    };
    await tryBody("no number", { password: "Onboarded-Passw0rd!" });
    await tryBody("not a number", { phoneNumber: "not a number" });
    await tryBody("a number no code was entered for", {
      phoneNumber: "+15555550345",
    });
    expect((await verify(token, inv.id, "+15555550346")).status).toBe(200);
    await tryBody("another number than the proven one", {
      phoneNumber: "+15555550347",
    });
    await tryBody(
      "the proven number written without the plus, a short password",
      {
        password: "short",
        phoneNumber: "15555550346",
      }
    );
    await pin(ONB, 6, "an invited recruiter, refused bodies", out);
    // the short password was not set: the old one still signs in
    const old = await supabase("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: inv.email, password: PASSWORD },
    });
    expect(old.status).toBe(200);
  });

  it("every staff role of the seed is refused (403): only an invited account may onboard", async () => {
    const out: Record<string, unknown> = {};
    for (const role of STAFF_ROLES) {
      const r = await as(role, "/api/auth/complete-onboarding", {
        method: "POST",
        body: { phoneNumber: "+15555550348" },
      });
      out[role] = { status: r.status, answer: r.json };
    }
    await pin(ONB, 5, "every staff role of the seed", out);
  });

  it("on a server that enforces the phone code: a password-only session of an account that was not invited gets nothing, an invited one only the number it proved, and the session is accepted afterwards (inbox 169)", async () => {
    const asked = (path: string, body?: unknown, t?: string) =>
      server(path, {
        method: body ? "POST" : "GET",
        token: t,
        body,
        twoFactor: true,
      });
    // a staff account made another way (no number, not invited): the exception does not apply to it
    const bare = await mk({ label: "pin.onb.enforced", type: "recruiter" });
    const bareToken = await bare.token();
    const bareOnboard = await asked(
      "/api/auth/complete-onboarding",
      { phoneNumber: "+15555550399" },
      bareToken
    );
    const bareProof = await verify(
      bareToken,
      bare.id,
      "+15555550399",
      GOOD,
      true
    );
    const bareStored = await readAccount(bare.id);
    // an account that already has a pinned number does not get it either
    const pinned = await mk({
      label: "pin.onb.enforced.pinned",
      type: "recruiter",
      pinnedPhone: "+15555550398",
    });
    const pinnedTry = await asked(
      "/api/auth/complete-onboarding",
      { phoneNumber: "+15555550397" },
      await pinned.token()
    );
    // an invited account: the number it proves, then done
    const inv = await mkInvited("pin.onb.enforced.invited");
    const token = await inv.token();
    const before = await asked("/api/auth/me", undefined, token);
    const unproven = await asked(
      "/api/auth/complete-onboarding",
      { phoneNumber: "+15555550396" },
      token
    );
    const proof = await verify(token, inv.id, "+15555550396", GOOD, true);
    const wrongCode = await verify(
      token,
      inv.id,
      "+15555550395",
      "111111",
      true
    );
    const done = await asked(
      "/api/auth/complete-onboarding",
      { phoneNumber: "+15555550396" },
      token
    );
    const after = await asked("/api/auth/me", undefined, token);
    const sibling = await asked("/api/auth/me", undefined, await inv.token());
    await pin(ONB, 4, "password-only session on the enforcing server", {
      accountMadeAnotherWay: {
        completeOnboarding: {
          status: bareOnboard.status,
          answer: bareOnboard.json,
        },
        verifyOtp: { status: bareProof.status, answer: bareProof.json },
        stored: pick(bareStored),
      },
      accountWithAPinnedNumber: {
        status: pinnedTry.status,
        answer: pinnedTry.json,
      },
      invitedAccount: {
        meBefore: { status: before.status, answer: before.json },
        numberNoCodeWasEnteredFor: {
          status: unproven.status,
          answer: unproven.json,
        },
        proof: { status: proof.status },
        wrongCode: { status: wrongCode.status, answer: wrongCode.json },
        completeOnboarding: { status: done.status, answer: done.json },
        meAfterOnTheSameToken: after.status,
        meOnAnotherPasswordOnlySessionOfTheSamePerson: {
          status: sibling.status,
          answer: sibling.json,
        },
        stored: pick(await readAccount(inv.id)),
      },
    });
  });

  it("a jobseeker is refused (403), no token 401, a bad token 403", async () => {
    const out: Record<string, unknown> = {};
    const js = await as("jobseeker", "/api/auth/complete-onboarding", {
      method: "POST",
      body: { password: "Onboarded-Passw0rd!" },
    });
    out.jobseeker = { status: js.status, answer: js.json };
    Object.assign(
      out,
      await noTokenAnswers("/api/auth/complete-onboarding", { method: "POST" })
    );
    await pin(ONB, 3, "refusals", out);
  });
});

const sentSince = (from: number) =>
  newLines(from).map((l) => ({
    kind: l.kind,
    to: l.to,
    from: l.from,
    subject: l.subject,
    attachments: l.attachments,
  }));

describe("POST /api/auth/send-confirmation-welcome and first-login-reminder", () => {
  it("staff get 'not a jobseeker' and nothing is sent", async () => {
    const before = outboundLines().length;
    const out: Record<string, unknown> = {};
    for (const role of STAFF_ROLES) {
      for (const path of [
        "send-confirmation-welcome",
        "first-login-reminder",
      ]) {
        const r = await as(role, `/api/auth/${path}`, { method: "POST" });
        out[`${role} ${path}`] = { status: r.status, answer: r.json };
      }
    }
    await pin(MAILS, 1, "staff", out);
    expect(outboundLines().length).toBe(before);
  });

  it("a jobseeker gets the welcome mail once (the flag is stored); no template means no agreement mail", async () => {
    const js = await mk({
      label: "pin.welcome",
      type: "jobseeker",
      userMetadata: { name: "Wanda Welcome" },
    });
    const token = await js.token();
    const before = outboundLines().length;
    const first = await server("/api/auth/send-confirmation-welcome", {
      method: "POST",
      token,
    });
    const sent = sentSince(before);
    const again = await server("/api/auth/send-confirmation-welcome", {
      method: "POST",
      token,
    });
    const stored = (await readAccount(js.id)).user_metadata;
    await pin(MAILS, 2, "welcome", {
      first: { status: first.status, answer: first.json },
      mailsAfterFirst: sent,
      again: { status: again.status, answer: again.json },
      mailsAfterSecond: sentSince(before),
      storedFlag: stored.welcome_email_sent ?? null,
    });
  });

  it("the setup reminder: skipped when the profile exists, sent once otherwise", async () => {
    const withProfile = await mk({
      label: "pin.reminder.profile",
      type: "jobseeker",
      userMetadata: { hasProfile: true },
    });
    const without = await mk({
      label: "pin.reminder.none",
      type: "jobseeker",
      userMetadata: { name: "Rhea Reminder" },
    });
    const noEmailYet = outboundLines().length;
    const a = await server("/api/auth/first-login-reminder", {
      method: "POST",
      token: await withProfile.token(),
    });
    const t = await without.token();
    const b = await server("/api/auth/first-login-reminder", {
      method: "POST",
      token: t,
    });
    const mails = sentSince(noEmailYet);
    const c = await server("/api/auth/first-login-reminder", {
      method: "POST",
      token: t,
    });
    await pin(MAILS, 3, "reminder", {
      withProfile: { status: a.status, answer: a.json },
      without: { status: b.status, answer: b.json },
      mails,
      withoutAgain: { status: c.status, answer: c.json },
      mailsAfterAll: sentSince(noEmailYet),
      storedFlag:
        (await readAccount(without.id)).user_metadata.setup_reminder_sent ??
        null,
    });
  });

  it("no token is 401 and a bad token 403, on both", async () => {
    await pin(MAILS, 4, "refusals", {
      welcome: await noTokenAnswers("/api/auth/send-confirmation-welcome", {
        method: "POST",
      }),
      reminder: await noTokenAnswers("/api/auth/first-login-reminder", {
        method: "POST",
      }),
    });
  });
});
