// API pins for the rest of /api/profile and for the e-mail check (R-9, recorded on the code as it is, before the split):
//   PUT /api/profile/draft              the Create Profile form's autosave: the caller's one draft, made or updated
//   GET /api/profile/draft              the caller's own draft (or none)
//   GET /api/profile/check-email        "is this e-mail free?" - the one the screens use (PersonalInfoForm)
//   GET /api/jobseekers/api/profile/check-email   a second copy registered inside the jobseekers router, so it answers at
//                                       this odd path; no screen calls it (nothing in client/src does)
//
// All four need a sign-in and nothing more: a jobseeker can ask about any address and is told whether a profile or a draft
// has it, with that profile's or draft's own id (inbox 161, security: it lets a signed-in person list who is on the books).
// The two copies answer the same, except where noted by the pins. A seeded draft belongs to its owner (an account has one
// draft): the sweep puts the three back.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  ALL_STAFF,
  answerOf,
  answerOfRun,
  call,
  draftOf,
  JOBSEEKER_DRAFTS,
  JOBSEEKERS,
  makeAccount,
  makeProfile,
  seededSnapshot,
  seededState,
  STAFF_IDS,
  sweepJobseekers,
  withToken,
  type Seeded,
} from "./jobseeker-helpers";

const DIR = "api-profile-draft";
const MAIL = "api-profile-check-email";
const MAIL2 = "api-jobseekers-check-email";
const draft = (over: Record<string, unknown> = {}) => ({
  firstName: "R9",
  lastName: "Autosave",
  email: "r9-autosave@example.test",
  currentStep: 2,
  ...over,
});

let before: Seeded;
beforeAll(async () => {
  await sweepJobseekers();
  before = await seededSnapshot();
});
// a create by a draft's owner removes the draft and a save changes it: each test starts from the seeded three
afterEach(async () => {
  await sweepJobseekers(before);
});
afterAll(async () => {
  await sweepJobseekers(before);
  await seededState(before, true);
});

describe("PUT and GET /api/profile/draft", () => {
  it("a jobseeker's own autosave: the first save makes the draft, the next ones update it, and the get returns the form data with the draft's id inside it", async () => {
    const out: Record<string, unknown> = {};
    const mine = await makeAccount("autosave");
    const t = await mine.token();
    out["a get before any save"] = answerOf(
      await withToken(t, "/api/profile/draft")
    );
    const first = await withToken(t, "/api/profile/draft", {
      method: "PUT",
      body: draft(),
    });
    expect(first.status, first.text).toBe(200);
    out["first save"] = answerOfRun(first);
    const second = await withToken(t, "/api/profile/draft", {
      method: "PUT",
      body: draft({ currentStep: 3, city: "Toronto" }),
    });
    out["second save"] = answerOfRun(second);
    const got = await withToken(t, "/api/profile/draft");
    out["get after"] = answerOfRun(got);
    expect(await draftOf(mine.id)).toHaveLength(1);
    out["a save with no body"] = answerOfRun(
      await withToken(t, "/api/profile/draft", { method: "PUT", body: {} })
    );
    out["the row after that"] = (await draftOf(mine.id))[0].form_data;
    out["a save with a step that is not a number"] = answerOfRun(
      await withToken(t, "/api/profile/draft", {
        method: "PUT",
        body: draft({ currentStep: "three" }),
      })
    );
    await pin(DIR, 1, "a jobseeker's autosave", out);
  });

  it("every staff account saves and reads its own draft; a draft is its owner's: another account's get never shows it", async () => {
    const out: Record<string, unknown> = {};
    let n = 0;
    for (const who of ALL_STAFF) {
      const body = draft({
        email: `r9-staffsave-${++n}@example.test`,
        currentStep: n,
      });
      const put = await call(who, "/api/profile/draft", {
        method: "PUT",
        body,
      });
      expect(put.status, `${who}: ${put.text}`).toBe(200);
      const got = await call(who, "/api/profile/draft");
      expect(got.json.draft.email, who).toBe(body.email);
      expect(await draftOf(STAFF_IDS[who])).toHaveLength(1);
      out[who] = { put: answerOfRun(put), get: answerOfRun(got) };
    }
    out["Casey (her seeded draft)"] = answerOfRun(
      await call("js:cash", "/api/profile/draft")
    );
    out["Sam (no draft)"] = answerOf(
      await call("js:sin", "/api/profile/draft")
    );
    expect(JOBSEEKER_DRAFTS.jobseeker).toBeDefined();
    await pin(DIR, 2, "every staff account", {
      ...out,
      ...(await noTokenAnswers("/api/profile/draft")),
      noTokenOnPut: (
        await noTokenAnswers("/api/profile/draft", {
          method: "PUT",
          body: draft(),
        })
      ).noToken,
    });
  });
});

describe("GET /api/profile/check-email and its copy under /api/jobseekers", () => {
  const ask = (path: string, who: Parameters<typeof call>[0], email?: string) =>
    call(
      who,
      email === undefined ? path : `${path}?email=${encodeURIComponent(email)}`
    );

  for (const [DIR2, path, n] of [
    [MAIL, "/api/profile/check-email", 1],
    [MAIL2, "/api/jobseekers/api/profile/check-email", 2],
  ] as const) {
    it(`${path}: any signed-in account is told whether a profile or a draft has an address, with that row's id`, async () => {
      const out: Record<string, unknown> = {};
      const made = await makeProfile("admin", `mail${n}`);
      for (const who of ["admin", "sales", "js:sin", "js:signup"] as const) {
        out[`${who}: a seeded profile's e-mail`] = answerOf(
          await ask(path, who, JOBSEEKERS.cash.email)
        );
      }
      out["a made profile's e-mail"] = answerOfRun(
        await ask(path, "recruiter", made.email)
      );
      out["the e-mail of a seeded draft"] = answerOf(
        await ask(path, "js:sin", "draft.one@example.test")
      );
      out["a free e-mail"] = answerOf(
        await ask(path, "js:sin", "r9-free@example.test")
      );
      out["the same in capitals (the match is exact)"] = answerOf(
        await ask(path, "js:sin", JOBSEEKERS.cash.email.toUpperCase())
      );
      out["with spaces around"] = answerOf(
        await ask(path, "js:sin", ` ${JOBSEEKERS.cash.email} `)
      );
      out["a staff account's address (no profile)"] = answerOf(
        await ask(path, "js:sin", "recruiter@example.test")
      );
      out["no e-mail"] = answerOf(await ask(path, "admin"));
      out["an empty e-mail"] = answerOf(await ask(path, "admin", ""));
      out["the e-mail sent twice"] = answerOf(
        await call("admin", `${path}?email=a@example.test&email=b@example.test`)
      );
      out["a pattern character"] = answerOf(await ask(path, "admin", "%"));
      await pin(DIR2, 1, "who is told what", {
        ...out,
        ...(await noTokenAnswers(`${path}?email=a@example.test`)),
      });
    });
  }
});
