// API pins for the rest of /api/profile and for the e-mail check (R-9; the e-mail check since DEV-12, inbox 161):
//   PUT /api/profile/draft              the Create Profile form's autosave: the caller's one draft, made or updated
//   GET /api/profile/draft              the caller's own draft (or none)
//   GET /api/profile/check-email        "is this e-mail free?" for the Create Profile form (PersonalInfoForm)
//
// The drafts need a sign-in and nothing more (the caller's own). The e-mail check is for JOBSEEKER_WRITE_ROLES (admin,
// recruiter, recruiter manager, director; the super admin is an admin) for any address, and for a jobseeker only for their
// own address (compared trimmed, in lower case); everyone else gets 403 and no answer about who is on the books. The copy
// that was registered inside the jobseekers router (GET /api/jobseekers/api/profile/check-email, which nothing called) is
// gone. A seeded draft belongs to its owner (an account has one draft): the sweep puts the three back.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import { signupEmail, STAFF } from "../support/api";
import {
  ALL_STAFF,
  answerOf,
  answerOfRun,
  call,
  draftOf,
  JOBSEEKER_DRAFTS,
  BEYOND_SCREEN,
  JOBSEEKERS,
  makeAccount,
  makeProfile,
  SCREEN_WRITERS,
  seededSnapshot,
  seededState,
  STAFF_IDS,
  sweepJobseekers,
  withToken,
  type Seeded,
} from "./jobseeker-helpers";

const DIR = "api-profile-draft";
const MAIL = "api-profile-check-email";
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

describe("GET /api/profile/check-email", () => {
  const path = "/api/profile/check-email";
  const ask = (who: Parameters<typeof call>[0], email?: string) =>
    call(
      who,
      email === undefined ? path : `${path}?email=${encodeURIComponent(email)}`
    );

  it("the four roles (and the super admin) are told whether a profile or a draft has any address, with that row's id", async () => {
    const out: Record<string, unknown> = {};
    const made = await makeProfile("admin", "mail1");
    for (const who of SCREEN_WRITERS) {
      out[`${who}: a seeded profile's e-mail`] = answerOf(
        await ask(who, JOBSEEKERS.cash.email)
      );
    }
    out["a made profile's e-mail"] = answerOfRun(
      await ask("recruiter", made.email)
    );
    out["the e-mail of a seeded draft"] = answerOf(
      await ask("admin", "draft.one@example.test")
    );
    out["a free e-mail"] = answerOf(await ask("admin", "r9-free@example.test"));
    out["the same in capitals (the match is exact)"] = answerOf(
      await ask("admin", JOBSEEKERS.cash.email.toUpperCase())
    );
    out["with spaces around"] = answerOf(
      await ask("admin", ` ${JOBSEEKERS.cash.email} `)
    );
    out["a staff account's address (no profile)"] = answerOf(
      await ask("admin", "recruiter@example.test")
    );
    out["no e-mail"] = answerOf(await ask("admin"));
    out["an empty e-mail"] = answerOf(await ask("admin", ""));
    out["the e-mail sent twice"] = answerOf(
      await call("admin", `${path}?email=a@example.test&email=b@example.test`)
    );
    out["a pattern character"] = answerOf(await ask("admin", "%"));
    await pin(MAIL, 1, "who is told what", {
      ...out,
      ...(await noTokenAnswers(`${path}?email=a@example.test`)),
    });
  });

  it("the bookkeeper, the accountant manager and sales get 403 for any address, their own too; a jobseeker is told only about their own address and gets 403 for any other, or for none", async () => {
    const out: Record<string, unknown> = {};
    for (const who of BEYOND_SCREEN) {
      out[`${who}: a seeded profile's e-mail`] = answerOf(
        await ask(who, JOBSEEKERS.cash.email)
      );
      out[`${who}: their own address`] = answerOf(
        await ask(who, STAFF[who].email)
      );
      out[`${who}: no address`] = answerOf(await ask(who));
      for (const key of Object.keys(out).filter((k) => k.startsWith(who)))
        expect((out[key] as any).status, key).toBe(403);
    }
    // a jobseeker: their own address (which a profile has, so it is not free), another's, a draft's, none
    out["Sam: his own address"] = answerOf(
      await ask("js:sin", JOBSEEKERS.sin.email)
    );
    out["Sam: his own address with spaces and capitals (the match is exact)"] =
      answerOf(await ask("js:sin", `  ${JOBSEEKERS.sin.email.toUpperCase()} `));
    out["Sam: Casey's address"] = answerOf(
      await ask("js:sin", JOBSEEKERS.cash.email)
    );
    out["Sam: the e-mail of a seeded draft"] = answerOf(
      await ask("js:sin", "draft.one@example.test")
    );
    out["Sam: a staff account's address"] = answerOf(
      await ask("js:sin", "recruiter@example.test")
    );
    out["Sam: a free e-mail"] = answerOf(
      await ask("js:sin", "r9-free@example.test")
    );
    out["Sam: no e-mail"] = answerOf(await ask("js:sin"));
    out["Sam: an empty e-mail"] = answerOf(await ask("js:sin", ""));
    out["the signed-up jobseeker: their own address (free)"] = answerOf(
      await ask("js:signup", signupEmail)
    );
    out["the signed-up jobseeker: Sam's address"] = answerOf(
      await ask("js:signup", JOBSEEKERS.sin.email)
    );
    for (const [key, status] of [
      ["Sam: his own address", 200],
      ["Sam: Casey's address", 403],
      ["Sam: the e-mail of a seeded draft", 403],
      ["Sam: a staff account's address", 403],
      ["Sam: a free e-mail", 403],
      ["Sam: no e-mail", 403],
      ["Sam: an empty e-mail", 403],
      ["the signed-up jobseeker: their own address (free)", 200],
      ["the signed-up jobseeker: Sam's address", 403],
    ] as const)
      expect((out[key] as any).status, key).toBe(status);
    await pin(MAIL, 2, "who is refused", out);
  });
});
