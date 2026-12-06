// Migration 042 (DEV-10): the activity log can only be written by the server (with its service key). Through
// Supabase's data API, with a user's own token,
//   - a jobseeker, a verified admin and a verified recruiter cannot add a row (not even under their own id, which the
//     old policy allowed), change one of their own rows (hide it with is_deleted, rewrite what it says) or delete one;
//   - the same with only the public key and no sign-in;
//   - staff still read the rows (the dashboard card and its live feed do), a jobseeker still gets none.
// The browser only ever reads this table, so nothing changes for anyone.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, inject } from "vitest";
import {
  JOBSEEKERS,
  STAFF,
  freshToken,
  jobseekerEmails,
  staffEmails,
  supabase,
} from "../support/api";
import { expectNoGrant } from "../support/data-api";

const service = () => ({
  token: inject("stack").serviceKey,
  key: inject("stack").serviceKey,
});
const sessionOf = (token: string) =>
  JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString())
    .session_id as string;
const flag = (enabled: boolean) =>
  supabase("/rest/v1/feature_flags?on_conflict=key", {
    ...service(),
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: [{ key: "staff_two_factor_enforced", enabled }],
  });
const recordSession = (session: string, user: string) =>
  supabase("/rest/v1/staff_2fa_sessions?on_conflict=session_id", {
    ...service(),
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: [
      {
        session_id: session,
        user_id: user,
        verified_at: new Date().toISOString(),
      },
    ],
  });
/** Every row of the log, read with the service key (which skips grants and row security). */
const snapshot = async () => {
  const r = await supabase(
    "/rest/v1/recent_activities?select=*&order=id.asc",
    service()
  );
  expect(r.status, r.text).toBe(200);
  return r.text;
};
const MARK = "DEV10 log guard";

const sessions: string[] = [];
let callers: { who: string; token: string | undefined; id: string | null }[] =
  [];
const ret = { Prefer: "return=representation" };

const clean = () =>
  supabase(
    `/rest/v1/recent_activities?actor_name=eq.${encodeURIComponent(MARK)}`,
    { ...service(), method: "DELETE" }
  );

beforeAll(async () => {
  expect((await flag(true)).status).toBeLessThan(300);
  const admin = await freshToken(staffEmails.admin);
  const recruiter = await freshToken(staffEmails.recruiter);
  for (const [token, id] of [
    [admin, STAFF.admin.id],
    [recruiter, STAFF.recruiter.id],
  ]) {
    sessions.push(sessionOf(token));
    expect((await recordSession(sessionOf(token), id)).status).toBeLessThan(
      300
    );
  }
  callers = [
    { who: "verified admin", token: admin, id: STAFF.admin.id },
    { who: "verified recruiter", token: recruiter, id: STAFF.recruiter.id },
    {
      who: "jobseeker",
      token: await freshToken(jobseekerEmails.sin),
      id: JOBSEEKERS.sin.id,
    },
    { who: "nobody signed in", token: undefined, id: null },
  ];
  await clean();
});

afterAll(async () => {
  await clean();
  for (const s of sessions) {
    await supabase(`/rest/v1/staff_2fa_sessions?session_id=eq.${s}`, {
      ...service(),
      method: "DELETE",
    });
  }
  await flag(false);
});

const row = (actorId: string) => ({
  id: randomUUID(),
  actor_id: actorId,
  actor_name: MARK,
  actor_type: "user",
  action_type: "update_client",
  action_verb: "updated",
  primary_entity_type: "client",
  display_message: "forged line",
  category: "client_management",
});

describe("the activity log is written by the server only", () => {
  it("nobody can add a row, not even under their own id", async () => {
    const before = await snapshot();
    for (const { who, token, id } of callers) {
      const r = await supabase("/rest/v1/recent_activities", {
        token,
        method: "POST",
        headers: ret,
        body: row(id ?? randomUUID()),
      });
      expectNoGrant(r, "recent_activities", `${who} adds a row`);
    }
    expect(await snapshot()).toBe(before);
  });

  it("nobody can change or hide a row of their own, or delete one", async () => {
    for (const { who, token, id } of callers) {
      // a row the server wrote for this person (made here with the service key), then the attempts on it
      const mine = row(id ?? randomUUID());
      const made = await supabase("/rest/v1/recent_activities", {
        ...service(),
        method: "POST",
        headers: ret,
        body: mine,
      });
      expect(made.status, made.text).toBe(201);
      const before = await snapshot();
      const calls: [string, string, unknown][] = [
        [
          "PATCH",
          `/rest/v1/recent_activities?id=eq.${mine.id}`,
          { is_deleted: true },
        ],
        [
          "PATCH",
          `/rest/v1/recent_activities?id=eq.${mine.id}`,
          { display_message: "rewritten" },
        ],
        ["DELETE", `/rest/v1/recent_activities?id=eq.${mine.id}`, undefined],
      ];
      for (const [method, path, body] of calls) {
        const r = await supabase(path, {
          token,
          method,
          headers: ret,
          body,
        });
        expectNoGrant(r, "recent_activities", `${who} ${method}`);
      }
      expect(await snapshot()).toBe(before);
    }
  });

  it("staff still read the log; a jobseeker gets no rows", async () => {
    for (const { who, token } of callers) {
      const r = await supabase(
        "/rest/v1/recent_activities?select=id&order=created_at.desc&limit=5",
        { token }
      );
      if (who === "verified admin" || who === "verified recruiter") {
        expect(r.status, `${who}: ${r.text}`).toBe(200);
        expect((r.json as unknown[]).length, who).toBeGreaterThan(0);
      } else {
        // a jobseeker has no read policy; nobody signed in has no grant at all
        const refused = [401, 403].includes(r.status);
        expect(
          refused || (r.status === 200 && r.json.length === 0),
          `${who}: ${r.status} ${r.text}`
        ).toBe(true);
      }
    }
  });
});
