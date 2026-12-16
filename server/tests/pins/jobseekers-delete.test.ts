// API pins for DELETE /api/jobseekers/profile/:id, the Delete button of the All Jobseekers list (R-9, recorded on the
// code as it is, before the split).
//
// `authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"])` (the super admin is an admin): the same
// roles the screen's button is shown to (`DELETE_JOBSEEKER_ROLES`), so four of the eight staff accounts reach the
// delete; the recruiter, the bookkeeper, the accountant manager, sales and every jobseeker (the owner too) get 403.
//
// **The delete works** (inbox 162; before DEV-13 a trigger that only a database built from the migration files had stopped
// every delete with a 500): the profile row goes, the server answers 200 with the id, and it then sets the sign-in
// account's `hasProfile` flag to false itself (the account stays, its other metadata is kept) and writes one
// `delete_jobseeker` activity line. The pins store that for each role that reaches it, one fresh profile each.
//
// Writes only on profiles this file makes, removed by the sweep.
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
  it("the roles of the button (and the super admin) delete a profile (200, the row goes, the account stays with hasProfile false); the other staff accounts and every jobseeker are refused with a 403; nothing changes for them", async () => {
    const out: Record<string, unknown> = {};
    const accounts: Record<string, unknown> = {};
    for (const role of DELETERS) {
      const target = await makeProfile("recruiter", `del-${role.slice(0, 5)}`);
      const total = await profileCount();
      const r = await del(role, target.profile.id);
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      expect(r.json.deletedId).toBe(target.profile.id);
      // the id is the one made for this role: the answers are compared with it taken out
      r.json.deletedId = "<the profile's id>";
      expect(await profileRow(target.profile.id)).toBeNull();
      expect(await profileCount()).toBe(total - 1);
      out[role] = answerOf(r);
      const account = await authUser(target.email);
      expect(account, `${role}: the sign-in account stays`).not.toBeNull();
      accounts[role] = { hasProfile: account.user_metadata.hasProfile };
    }
    for (const role of DELETERS) expect(out[role], role).toEqual(out.admin);
    for (const role of DELETERS)
      expect(accounts[role], role).toEqual({ hasProfile: false });
    const target = await makeProfile("recruiter", "del");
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
    const account = await authUser(target.email);
    expect(account.user_metadata.hasProfile).toBe(true);
    await pin(DIR, 1, "who deletes a profile and what it answers", {
      rolesThatReachIt: [...DELETERS],
      reached: out.admin,
      accountAfterTheDelete: accounts.admin,
      accountAfterARefusedDelete: {
        hasProfile: account.user_metadata.hasProfile,
      },
      refused: { ...refused, "the profile's owner": answerOf(owner) },
      ...(await noTokenAnswers(`/api/jobseekers/profile/${target.profile.id}`, {
        method: "DELETE",
      })),
    });
  });

  it("a profile nobody has is a 404, something that is not an id a 500, a deleted profile a 404 the second time, a seeded profile is refused to a refused role and not touched", async () => {
    const out: Record<string, unknown> = {};
    out.unknown = answerOf(await del("admin", NO_SUCH_ID));
    out.notAnId = answerOf(await del("admin", "not-an-id"));
    out["unknown id as a refused role"] = answerOf(
      await del("recruiter", NO_SUCH_ID)
    );
    out["a seeded profile as the recruiter"] = answerOf(
      await del("recruiter", PROFILES.hybridEt)
    );
    const gone = await makeProfile("admin", "twice");
    out["a profile as the admin"] = answerOf(
      await del("admin", gone.profile.id)
    );
    out["the same profile a second time"] = answerOf(
      await del("admin", gone.profile.id)
    );
    out["the account id instead of the profile id"] = answerOf(
      await del("admin", (await makeProfile("admin", "acct")).profile.user_id)
    );
    await seededState(before);
    await pin(DIR, 2, "ids", out);
  });

  it("a delete writes one delete_jobseeker activity line, a refused one none", async () => {
    const made = await makeProfile("admin", "act");
    const deleteLines = async () =>
      (await jobseekerActivity()).filter(
        (a) => a.action_type === "delete_jobseeker"
      );
    const earlier = (await deleteLines()).length;
    const refused = await del("recruiter", made.profile.id);
    expect(refused.status).toBe(403);
    const none = (await deleteLines()).slice(earlier);
    expect(none).toEqual([]);
    const r = await del("recruiter_manager", made.profile.id);
    expect(r.status).toBe(200);
    const lines = (await deleteLines()).slice(earlier);
    expect(lines).toHaveLength(1);
    await pin(DIR, 3, "the activity line", {
      status: r.status,
      delete_jobseeker_lines_after_a_refused_delete: none.length,
      lines,
    });
  });
});
