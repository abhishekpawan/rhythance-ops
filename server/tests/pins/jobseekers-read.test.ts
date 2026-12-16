// API pins for the reads of one profile (R-9, recorded on the code as it is, before the split):
//   GET /api/jobseekers/profile/:id   the profile view; the id may be the profile's own id or the account's id
//   GET /api/profile                  the signed-in person's own profile (the jobseeker's own pages)
//
// The first has no role check on the route: the handler lets in staff (all eight, `sales` too) and the profile's owner
// (`canAccessProfile`); another jobseeker gets 403 (this is the "owner check" the deliberate break removes). The answer
// is the whole row in camelCase with the documents' AI answers, the creator's and last changer's account and the
// inactivity flag (60 days, so these are asked of the fixed-clock server). The second finds the profile by the caller's
// account and answers 500 when there is none (a staff account, a jobseeker who has not made a profile yet).
//
// Read-only on the seeded rows; the AI answers are written on a profile this file makes and removed with it.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  ALL_STAFF,
  answerOf,
  call,
  JOBSEEKERS,
  makeProfile,
  NO_SUCH_ID,
  NOT_VIEWERS,
  PROFILES,
  SCREEN_READERS,
  seededSnapshot,
  seededState,
  sweepJobseekers,
  withToken,
  type Made,
  type Seeded,
} from "./jobseeker-helpers";
import { stack, supabase } from "../support/api";

const DIR = "api-jobseekers-profile";
const OWN_DIR = "api-profile-own";
const view = (id: string) => `/api/jobseekers/profile/${id}`;

let before: Seeded;
beforeAll(async () => {
  await sweepJobseekers();
  before = await seededSnapshot();
});
afterAll(async () => {
  await sweepJobseekers(before);
  await seededState(before, true);
});

describe("GET /api/jobseekers/profile/:id", () => {
  it("the roles of the screen read any profile and get the same answer; sales is refused; no token 401, a bad token 403", async () => {
    const out: Record<string, unknown> = {};
    const first = await call("admin", view(PROFILES.sin), { fixedClock: true });
    expect(first.status).toBe(200);
    for (const role of SCREEN_READERS) {
      const r = await call(role, view(PROFILES.sin), { fixedClock: true });
      expect(answerOf(r), role).toEqual(answerOf(first));
    }
    out.staff = { roles: [...SCREEN_READERS], ...answerOf(first) };
    // sales is refused before the profile is looked up: a profile that is not there is a 403 too
    out.refused = {};
    for (const role of NOT_VIEWERS) {
      const r = await call(role, view(PROFILES.sin), { fixedClock: true });
      expect(r.status, role).toBe(403);
      const gone = await call(role, view(NO_SUCH_ID), { fixedClock: true });
      expect(gone.status, role).toBe(403);
      (out.refused as Record<string, unknown>)[role] = answerOf(r);
    }
    out.cash = answerOf(
      await call("admin", view(PROFILES.cash), { fixedClock: true })
    );
    out.hybridNoDocuments = answerOf(
      await call("admin", view(PROFILES.hybrid), { fixedClock: true })
    );
    out.pendingWithPermit = answerOf(
      await call("admin", view(PROFILES.hybridEt), { fixedClock: true })
    );
    out.withPermit = answerOf(
      await call("admin", view(PROFILES.corp), { fixedClock: true })
    );
    await pin(DIR, 1, "read by staff", {
      ...out,
      ...(await noTokenAnswers(view(PROFILES.sin), { fixedClock: true })),
    });
  });

  it("a jobseeker reads their own profile and no other: the owner check", async () => {
    const out: Record<string, unknown> = {};
    for (const key of ["sin", "cash", "hybrid", "corp", "hybridEt"] as const) {
      const own = await call(`js:${key}`, view(PROFILES[key]), {
        fixedClock: true,
      });
      const staff = await call("admin", view(PROFILES[key]), {
        fixedClock: true,
      });
      expect(own.status, key).toBe(200);
      expect(answerOf(own), key).toEqual(answerOf(staff));
    }
    // each of the five asks for Sam's profile and for Casey's
    for (const key of [
      "cash",
      "hybrid",
      "corp",
      "hybridEt",
      "signup",
    ] as const) {
      const r = await call(`js:${key}`, view(PROFILES.sin), {
        fixedClock: true,
      });
      expect(r.status, `${key} reads Sam`).toBe(403);
      out[`${key} reads Sam`] = answerOf(r);
    }
    const sam = await call("js:sin", view(PROFILES.cash), { fixedClock: true });
    expect(sam.status).toBe(403);
    out["Sam reads Casey"] = answerOf(sam);
    // by the account's id instead of the profile's own id: same rule
    const byUser = await call("js:sin", view(JOBSEEKERS.sin.id), {
      fixedClock: true,
    });
    expect(byUser.status).toBe(200);
    out["Sam by his account id"] = {
      status: byUser.status,
      sameAsByProfileId:
        JSON.stringify(byUser.json) ===
        JSON.stringify(
          (await call("js:sin", view(PROFILES.sin), { fixedClock: true })).json
        ),
    };
    const otherUser = await call("js:cash", view(JOBSEEKERS.sin.id), {
      fixedClock: true,
    });
    out["Casey by Sam's account id"] = answerOf(otherUser);
    expect(otherUser.status).toBe(403);
    await pin(DIR, 2, "a jobseeker reads their own and not another's", out);
  });

  it("an id nobody has is a 404 (the owner check never runs); something that is not an id is a 500", async () => {
    const out: Record<string, unknown> = {};
    for (const who of ["admin", "js:sin"] as const) {
      out[`${who} unknown id`] = answerOf(await call(who, view(NO_SUCH_ID)));
      out[`${who} not an id`] = answerOf(await call(who, view("not-an-id")));
    }
    expect((out["admin unknown id"] as any).status).toBe(404);
    await pin(DIR, 3, "unknown ids", out);
  });

  describe("a profile with documents that have AI answers", () => {
    let made: Made;
    const ids = {
      checked: randomUUID(),
      notChecked: randomUUID(),
      noAnswer: randomUUID(),
      old: randomUUID(),
    };
    beforeAll(async () => {
      made = await makeProfile("recruiter", "ai", {
        documents: [
          {
            documentType: "sin",
            documentPath: "r9-nobody/a.pdf",
            documentFileName: "a.pdf",
            id: ids.checked,
          },
          {
            documentType: "government_id",
            documentPath: "r9-nobody/b.pdf",
            documentFileName: "b.pdf",
            id: ids.notChecked,
          },
          {
            documentType: "other",
            documentPath: "r9-nobody/c.pdf",
            documentFileName: "c.pdf",
            id: ids.noAnswer,
          },
          {
            documentType: "other",
            documentPath: "r9-nobody/d.pdf",
            documentFileName: "d.pdf",
          },
        ],
      });
      const row = (
        document_id: string,
        ai_response: unknown,
        document_status = "active"
      ) => ({
        document_id,
        ai_response,
        input_tokens: 0,
        output_tokens: 0,
        llm_model_name: "test",
        document_status,
      });
      const r = await supabase("/rest/v1/ai_validation", {
        token: stack().serviceKey,
        key: stack().serviceKey,
        method: "POST",
        body: [
          row(ids.checked, {
            check_status: "checked",
            document_authentication_percentage: 91,
            is_tampered: false,
            is_blurry: false,
            is_text_clear: true,
            is_resubmission_required: false,
            notes: "R9 fine",
          }),
          row(
            ids.checked,
            { document_authentication_percentage: 3, notes: "R9 OLD" },
            "inactive"
          ),
          row(ids.notChecked, {
            check_status: "not_checked",
            not_checked_reason: "vendor_quota",
          }),
        ],
      });
      expect(r.status, r.text).toBeLessThan(300);
    });
    afterAll(async () => {
      await supabase(
        `/rest/v1/ai_validation?document_id=in.(${Object.values(ids).join(",")})`,
        { token: stack().serviceKey, key: stack().serviceKey, method: "DELETE" }
      );
    });

    it("each document carries its current AI answer, a document with none carries null, and the creator and the owner's own read are the same row", async () => {
      const staff = await call("recruiter", view(made.profile.id), {
        fixedClock: true,
      });
      expect(staff.status).toBe(200);
      const own = await withToken(await made.token(), view(made.profile.id), {
        fixedClock: true,
      });
      expect(own.status).toBe(200);
      expect(own.json).toEqual(staff.json);
      await pin(
        DIR,
        4,
        "documents with and without AI answers",
        answerOf(staff)
      );
    });

    it("the owner's own read of /api/profile is the same row with the rejection reason under its own name", async () => {
      const own = await withToken(await made.token(), "/api/profile");
      expect(own.status).toBe(200);
      await pin(OWN_DIR, 1, "a made profile read by its owner", answerOf(own));
    });
  });
});

describe("GET /api/profile", () => {
  it("each seeded jobseeker reads their own profile; a staff account and a jobseeker with no profile get a 500; no token 401, a bad token 403", async () => {
    const out: Record<string, unknown> = {};
    for (const key of ["sin", "cash", "hybrid", "corp", "hybridEt"] as const) {
      const r = await call(`js:${key}`, "/api/profile");
      expect(r.status, key).toBe(200);
      out[key] = answerOf(r);
    }
    for (const who of [...ALL_STAFF, "js:signup"] as const) {
      const r = await call(who, "/api/profile");
      expect(r.status, who).toBe(500);
      out[who] = answerOf(r);
    }
    await pin(OWN_DIR, 2, "who reads what", {
      ...out,
      ...(await noTokenAnswers("/api/profile")),
    });
  });
});
