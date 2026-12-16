// API pins for DELETE /api/jobseekers/profile/:id, the Delete button of the All Jobseekers list (R-9, recorded on the
// code as it is, before the split).
//
// `authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"])` (the super admin is an admin): the same
// roles the screen's button is shown to (`DELETE_JOBSEEKER_ROLES`), so four of the eight staff accounts reach the
// delete; the recruiter, the bookkeeper, the accountant manager, sales and every jobseeker (the owner too) get 403.
//
// **The delete itself fails for everybody (inbox 162).** The database trigger `trg_jobseeker_profile_delete` runs
// `update_user_has_profile_on_profile_change()`, whose body (the same text as production's, migration 032) names its own
// variable `user_id` like the column, so every DELETE on `jobseeker_profiles` stops with "column reference user_id is
// ambiguous"; the server answers 500 "Failed to delete jobseeker profile" and the profile stays. Nothing is deleted, no
// activity line is written, and the sign-in account is untouched. The pins store that; the half of the route after the
// delete (the account's `hasProfile` flag, the 200 answer, the activity line) cannot be reached and is not pinned.
//
// Writes only on profiles this file makes, removed by the sweep (triggers off).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  answerOf,
  authUser,
  call,
  DELETERS,
  jobseekerActivity,
  makeProfile,
  NO_SUCH_ID,
  NOT_DELETERS,
  profileCount,
  profileRow,
  PROFILES,
  refusedWrites,
  seededSnapshot,
  seededState,
  sweepJobseekers,
  withToken,
  type Seeded,
} from "./jobseeker-helpers";

const DIR = "api-jobseekers-delete";
const del = (who: Parameters<typeof call>[0], id: string) =>
  call(who, `/api/jobseekers/profile/${id}`, { method: "DELETE" });

let before: Seeded;
beforeAll(async () => {
  await sweepJobseekers();
  before = await seededSnapshot();
});
afterAll(async () => {
  await sweepJobseekers(before);
  await seededState(before, true);
});

describe("DELETE /api/jobseekers/profile/:id", () => {
  it("the roles of the button (and the super admin) reach the delete and it fails with a 500, the profile and its account stay; the other staff accounts and every jobseeker are refused with a 403; nothing changes either way", async () => {
    const out: Record<string, unknown> = {};
    const target = await makeProfile("recruiter", "del");
    const total = await profileCount();
    for (const role of DELETERS) {
      const r = await del(role, target.profile.id);
      expect(r.status, `${role}: ${r.text}`).toBe(500);
      expect(await profileRow(target.profile.id)).not.toBeNull();
      expect(await profileCount()).toBe(total);
      out[role] = answerOf(r);
    }
    for (const role of DELETERS) expect(out[role], role).toEqual(out.admin);
    const account = await authUser(target.email);
    expect(account).not.toBeNull();
    expect(account.user_metadata.hasProfile).toBe(true);
    const refused = await refusedWrites(
      [...NOT_DELETERS, "js:sin", "js:signup"],
      (who) => del(who, target.profile.id),
      async () => (await profileRow(target.profile.id)) !== null
    );
    const owner = await withToken(
      await target.token(),
      `/api/jobseekers/profile/${target.profile.id}`,
      { method: "DELETE" }
    );
    expect(owner.status).toBe(403);
    expect(await profileRow(target.profile.id)).not.toBeNull();
    await pin(DIR, 1, "who reaches the delete and what it answers", {
      rolesThatReachIt: [...DELETERS],
      reached: out.admin,
      accountAfter: { hasProfile: account.user_metadata.hasProfile },
      refused: { ...refused, "the profile's owner": answerOf(owner) },
      ...(await noTokenAnswers(`/api/jobseekers/profile/${target.profile.id}`, {
        method: "DELETE",
      })),
    });
  });

  it("a profile nobody has is a 404, something that is not an id a 500, a seeded profile is refused to a refused role and not touched", async () => {
    const out: Record<string, unknown> = {};
    out.unknown = answerOf(await del("admin", NO_SUCH_ID));
    out.notAnId = answerOf(await del("admin", "not-an-id"));
    out["unknown id as a refused role"] = answerOf(
      await del("recruiter", NO_SUCH_ID)
    );
    out["a seeded profile as the recruiter"] = answerOf(
      await del("recruiter", PROFILES.hybridEt)
    );
    out["a seeded profile as the admin (the delete fails, nothing goes)"] =
      answerOf(await del("admin", PROFILES.hybridEt));
    out["the account id instead of the profile id"] = answerOf(
      await del("admin", (await makeProfile("admin", "acct")).profile.user_id)
    );
    await seededState(before);
    await pin(DIR, 2, "ids", out);
  });

  it("a failed delete writes no activity line", async () => {
    const made = await makeProfile("admin", "act");
    const r = await del("recruiter_manager", made.profile.id);
    expect(r.status).toBe(500);
    const lines = (await jobseekerActivity()).filter(
      (a) => a.action_type === "delete_jobseeker"
    );
    expect(lines).toEqual([]);
    await pin(DIR, 3, "no activity line", {
      status: r.status,
      delete_jobseeker_lines: lines.length,
    });
  });
});
