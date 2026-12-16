// API pins for who may verify, reject and activate a jobseeker profile (R-9, recorded on the code as it is, before the
// split):
//   PUT /api/jobseekers/profile/:id/status     pending, verified or rejected (a reason is required to reject)
//   PUT /api/jobseekers/profile/:id/activate   "marked as active": moves the last-activity date
//
// Both are for JOBSEEKER_VIEW_ROLES (inbox 158, DEV-12): admin, recruiter, bookkeeper, recruiter manager, accountant
// manager and director (the super admin is an admin), the same six the screens offer Update Status and Mark Active to
// (the journeys count the buttons). Sales and a jobseeker get 403 on `activate`; on `status` sales gets 403 before the
// profile is looked up, and a jobseeker may only put their own profile back to "pending" (the form does after an edit).
//
// Verifying a profile that has no employee number gives it the next "GS000001"-style code (the highest "GS..." code in the
// table plus one); the seed's numbers start with "E-", so the first code of the run is GS000001, then 2, 3 ... in the order
// this file verifies. Writes only on profiles this file makes.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  answerOf,
  answerOfRun,
  call,
  jobseekerActivity,
  makeProfile,
  NO_SUCH_ID,
  NOT_VIEWERS,
  patch,
  profileRow,
  PROFILES,
  SCREEN_READERS,
  seededSnapshot,
  seededState,
  sweepJobseekers,
  withToken,
  type Made,
  type Seeded,
} from "./jobseeker-helpers";

const DIR = "api-jobseekers-status";
const ACT = "api-jobseekers-activate";
const status = (id: string) => `/api/jobseekers/profile/${id}/status`;
const activate = (id: string) => `/api/jobseekers/profile/${id}/activate`;
const setStatus = (
  who: Parameters<typeof call>[0],
  id: string,
  body: unknown
) => call(who, status(id), { method: "PUT", body });

let before: Seeded;
beforeAll(async () => {
  await sweepJobseekers();
  before = await seededSnapshot();
});
afterAll(async () => {
  await sweepJobseekers(before);
  await seededState(before, true);
});

const codeOf = async (id: string) => (await profileRow(id)).employee_id;

describe("PUT /api/jobseekers/profile/:id/status", () => {
  it("the roles of the screen verify a profile, the bookkeeper and the accountant manager too; each verified profile gets the next employee code; sales is refused and nothing changes", async () => {
    const out: Record<string, unknown> = {};
    for (const role of SCREEN_READERS) {
      const made = await makeProfile("admin", "ver");
      const r = await setStatus(role, made.profile.id, { status: "verified" });
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const row = await profileRow(made.profile.id);
      expect(row.verification_status).toBe("verified");
      out[role] = {
        employeeCode: row.employee_id,
        message: r.json.message,
        status: r.json.profile.status,
      };
    }
    const target = await makeProfile("admin", "salesver");
    const refused: Record<string, unknown> = {};
    for (const role of NOT_VIEWERS) {
      const r = await setStatus(role, target.profile.id, {
        status: "verified",
      });
      expect(r.status, role).toBe(403);
      const row = await profileRow(target.profile.id);
      expect(row.verification_status).toBe("pending");
      expect(row.employee_id).toBeNull();
      // refused before the profile is looked up
      const gone = await setStatus(role, NO_SUCH_ID, { status: "verified" });
      expect(gone.status, role).toBe(403);
      refused[role] = answerOf(r);
    }
    await pin(DIR, 1, "verified by each staff account", {
      ...out,
      refused,
    });
  });

  it("the answer in full, and a profile that already has an employee number keeps it", async () => {
    const out: Record<string, unknown> = {};
    const made = await makeProfile("admin", "full");
    const r = await setStatus("recruiter", made.profile.id, {
      status: "verified",
    });
    out.verified = answerOfRun(r);
    const again = await setStatus("recruiter", made.profile.id, {
      status: "verified",
    });
    out.verifiedAgain = {
      message: again.json.message,
      code: await codeOf(made.profile.id),
    };
    const numbered = await makeProfile("admin", "numbered", {
      employeeId: "R9-OWN-1",
    });
    const n = await setStatus("recruiter", numbered.profile.id, {
      status: "verified",
    });
    out.hasOwnCode = {
      message: n.json.message,
      code: await codeOf(numbered.profile.id),
    };
    await pin(DIR, 2, "verified in full", out);
  });

  it("rejecting needs a reason; a verified profile is cleared of its reason, a pending one keeps it", async () => {
    const out: Record<string, unknown> = {};
    const made = await makeProfile("admin", "rej");
    for (const [name, body] of [
      ["no reason", { status: "rejected" }],
      ["empty reason", { status: "rejected", rejectionReason: "" }],
      ["spaces for a reason", { status: "rejected", rejectionReason: "   " }],
      ["null reason", { status: "rejected", rejectionReason: null }],
      ["a status that is not one", { status: "approved" }],
      ["no status", {}],
      ["status in capitals", { status: "VERIFIED" }],
      ["no body", undefined],
    ] as Array<[string, unknown]>)
      out[name] = answerOf(await setStatus("admin", made.profile.id, body));
    expect((await profileRow(made.profile.id)).verification_status).toBe(
      "pending"
    );
    const rej = await setStatus("bookkeeper", made.profile.id, {
      status: "rejected",
      rejectionReason: "R9 photo is blurry",
    });
    expect(rej.status, rej.text).toBe(200);
    out.rejected = answerOfRun(rej);
    const pend = await setStatus("recruiter_director", made.profile.id, {
      status: "pending",
    });
    const row1 = await profileRow(made.profile.id);
    out["pending after rejected"] = {
      status: pend.status,
      verification_status: row1.verification_status,
      rejection_reason: row1.rejection_reason,
    };
    const ver = await setStatus("recruiter_director", made.profile.id, {
      status: "verified",
    });
    const row2 = await profileRow(made.profile.id);
    out["verified after that"] = {
      status: ver.status,
      rejection_reason: row2.rejection_reason,
      verification_status: row2.verification_status,
    };
    const again = await setStatus("sales", made.profile.id, {
      status: "rejected",
      rejectionReason: "R9 changed my mind",
    });
    expect(again.status).toBe(403);
    out["a verified one rejected by sales"] = {
      status: again.status,
      verification_status: (await profileRow(made.profile.id))
        .verification_status,
    };
    await pin(DIR, 3, "rejection and reasons", out);
  });

  it("a jobseeker may put their own profile back to pending and nothing else: not verified, not rejected, not another person's", async () => {
    const out: Record<string, unknown> = {};
    const mine = await makeProfile("admin", "mine");
    const other = await makeProfile("admin", "theirs");
    const token = await mine.token();
    const ask = (id: string, body: unknown, t = token) =>
      withToken(t, status(id), { method: "PUT", body });
    await patch("jobseeker_profiles", mine.profile.id, {
      verification_status: "rejected",
      rejection_reason: "R9 expired permit",
    });
    out["own to verified"] = answerOf(
      await ask(mine.profile.id, { status: "verified" })
    );
    out["own to rejected"] = answerOf(
      await ask(mine.profile.id, { status: "rejected", rejectionReason: "r" })
    );
    expect((await profileRow(mine.profile.id)).verification_status).toBe(
      "rejected"
    );
    const back = await ask(mine.profile.id, { status: "pending" });
    expect(back.status, back.text).toBe(200);
    const row = await profileRow(mine.profile.id);
    out["own back to pending"] = {
      ...answerOfRun(back),
      stored: {
        verification_status: row.verification_status,
        rejection_reason: row.rejection_reason,
      },
    };
    out["another made profile to pending"] = answerOf(
      await ask(other.profile.id, { status: "pending" })
    );
    out["a seeded profile to pending (Sam's)"] = answerOf(
      await ask(PROFILES.sin, { status: "pending" })
    );
    out["an invalid status is a 400 before the owner is looked at"] = answerOf(
      await ask(other.profile.id, { status: "approved" })
    );
    out["rejecting with no reason is a 400 before the owner is looked at"] =
      answerOf(await ask(other.profile.id, { status: "rejected" }));
    out["an unknown id is a 404 before the owner is looked at"] = answerOf(
      await ask(NO_SUCH_ID, { status: "pending" })
    );
    out["a jobseeker with no profile"] = answerOf(
      await call("js:signup", status(PROFILES.sin), {
        method: "PUT",
        body: { status: "pending" },
      })
    );
    expect((await profileRow(other.profile.id)).verification_status).toBe(
      "pending"
    );
    await seededState(before);
    await pin(DIR, 4, "a jobseeker's own status", out);
  });

  it("ids: one nobody has is a 404, something that is not an id a 500; no token 401, a bad token 403", async () => {
    const out: Record<string, unknown> = {};
    out.unknown = answerOf(
      await setStatus("admin", NO_SUCH_ID, { status: "verified" })
    );
    out.notAnId = answerOf(
      await setStatus("admin", "not-an-id", { status: "verified" })
    );
    await pin(DIR, 5, "ids and tokens", {
      ...out,
      ...(await noTokenAnswers(status(NO_SUCH_ID), {
        method: "PUT",
        body: { status: "verified" },
      })),
    });
  });

  it("the activity lines: verify names the code, reject carries the reason and a high priority, pending says so", async () => {
    const made = await makeProfile("admin", "act");
    await setStatus("admin", made.profile.id, {
      status: "rejected",
      rejectionReason: "R9 reason",
    });
    await setStatus("admin", made.profile.id, { status: "pending" });
    await setStatus("admin", made.profile.id, { status: "verified" });
    const lines = (await jobseekerActivity()).filter((a) =>
      ["verify_jobseeker", "reject_jobseeker", "pending_jobseeker"].includes(
        a.action_type
      )
    );
    await pin(
      DIR,
      6,
      "the activity lines",
      lines.slice(-3).map((l) => ({
        ...l,
        display_message: l.display_message.replace(/GS\d{6}/, "GS<code>"),
        metadata: JSON.parse(
          JSON.stringify(l.metadata).replace(/GS\d{6}/, "GS<code>")
        ),
      }))
    );
  });
});

describe("PUT /api/jobseekers/profile/:id/activate", () => {
  let made: Made;
  beforeAll(async () => {
    made = await makeProfile("admin", "active");
  });

  it("the roles of the screen mark a profile active and the last-activity date moves; sales, a jobseeker, no token and a bad token are refused", async () => {
    const out: Record<string, unknown> = {};
    for (const role of SCREEN_READERS) {
      const was = (await profileRow(made.profile.id)).last_activity_at;
      await new Promise((r) => setTimeout(r, 20));
      const r = await call(role, activate(made.profile.id), { method: "PUT" });
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const row = await profileRow(made.profile.id);
      expect(Date.parse(row.last_activity_at), role).toBeGreaterThan(
        Date.parse(was)
      );
      out[role] = answerOf(r);
    }
    for (const role of SCREEN_READERS) expect(out[role]).toEqual(out.admin);
    const refused: Record<string, unknown> = {};
    for (const who of [...NOT_VIEWERS, "js:sin", "js:signup"] as const) {
      const was = (await profileRow(made.profile.id)).last_activity_at;
      const r = await call(who, activate(made.profile.id), { method: "PUT" });
      expect(r.status).toBe(403);
      expect((await profileRow(made.profile.id)).last_activity_at).toBe(was);
      refused[who] = answerOf(r);
    }
    // the owner of the profile is a jobseeker too, and is refused
    const own = await withToken(await made.token(), activate(made.profile.id), {
      method: "PUT",
    });
    refused["the profile's owner"] = answerOf(own);
    expect(own.status).toBe(403);
    await pin(ACT, 1, "marked active by each staff account", {
      staff: { roles: [...SCREEN_READERS], ...(out.admin as object) },
      refused,
      ...(await noTokenAnswers(activate(made.profile.id), { method: "PUT" })),
    });
  });

  it("an id nobody has is a 404, something that is not an id a 500; the activity line is the verify type with 'marked as active'", async () => {
    const out: Record<string, unknown> = {};
    out.unknown = answerOf(
      await call("admin", activate(NO_SUCH_ID), { method: "PUT" })
    );
    out.notAnId = answerOf(
      await call("admin", activate("not-an-id"), { method: "PUT" })
    );
    out.byUserId = answerOf(
      await call("admin", activate(made.profile.user_id), { method: "PUT" })
    );
    const lines = (await jobseekerActivity()).filter((a) =>
      a.display_message.includes("as active")
    );
    out.activity = lines.slice(-1);
    await pin(ACT, 2, "ids and the activity line", out);
  });
});
