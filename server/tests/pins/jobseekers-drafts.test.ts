// API pins for the drafts of the Create Profile form that staff and jobseekers keep on the server (R-9; roles since DEV-12,
// inbox 158): the five routes of /api/jobseekers/drafts.
//
//   GET /drafts, GET /drafts/:id, POST /drafts, DELETE /drafts/:id   JOBSEEKER_WRITE_ROLES (admin, recruiter, recruiter
//     manager, director; the super admin is an admin): the bookkeeper, the accountant manager, sales and a jobseeker get
//     403 and nothing changes. POST saves the caller's one draft (an account has at most one: a second POST updates it).
//   PUT /drafts/:id   the same four roles for staff; a jobseeker may change a draft that is theirs (their own form saves
//     its second and later drafts through it) and no other.
//
// The screens: the Drafts page and the staff Create Profile form are for admin, recruiter, recruiter manager and director;
// a jobseeker's own Create Profile form saves its first draft through `PUT /api/profile/draft` (see
// profile-draft-and-email.test.ts), which is also how these pins make a jobseeker's draft.
// Inbox 43: the creator and updater filters of the list are applied in the query, before the page is cut, so a page is full
// and the filtered total and the page count are of what matched (R-9b; before, the page was cut first and the total was a
// count of that page).
//
// Three drafts are seeded (recruiter's, recruiter manager's, Casey's): saving a draft as one of those owners changes the
// seeded row, so the sweep writes the three back. Everything else is made here and removed.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  answerOf,
  answerOfRun,
  BEYOND_SCREEN,
  call,
  draftCount,
  draftOf,
  draftRow,
  JOBSEEKER_DRAFTS,
  JOBSEEKERS,
  makeAccount,
  makeProfile,
  NO_SUCH_ID,
  profileRow,
  refusedWrites,
  SCREEN_WRITERS,
  seededSnapshot,
  seededState,
  STAFF_IDS,
  sweepJobseekers,
  withoutAccountStamps,
  withToken,
  type Seeded,
} from "./jobseeker-helpers";

const DIR = "api-jobseekers-drafts";
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
const list = (q: Record<string, string> = {}) =>
  `/api/jobseekers/drafts${Object.keys(q).length ? `?${qs(q)}` : ""}`;
/** A jobseeker's draft, made the way their own form makes the first one (PUT /api/profile/draft); returns its id. */
const jobseekerDraft = async (
  account: { id: string; token: () => Promise<string> },
  email: string
) => {
  const r = await withToken(await account.token(), "/api/profile/draft", {
    method: "PUT",
    body: draftBody(email),
  });
  expect(r.status, r.text).toBe(200);
  return (await draftOf(account.id))[0].id as string;
};
const draftBody = (email: string, over: Record<string, unknown> = {}) => ({
  firstName: "R9",
  lastName: "Draft",
  email,
  mobile: "+1 555 555 0500",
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

/** A short form of a list answer: who made each draft, the e-mail, and the paging numbers. */
const brief = (r: { status: number; json: any; text: string }) =>
  r.status === 200
    ? {
        status: r.status,
        drafts: r.json.drafts.map((d: any) => ({
          id: d.id,
          email: d.email,
          creator: d.creatorDetails?.name ?? null,
          updater: d.updaterDetails?.name ?? null,
        })),
        pagination: r.json.pagination,
      }
    : { status: r.status, answer: r.json ?? r.text };

describe("GET /api/jobseekers/drafts", () => {
  it("the four roles (and the super admin) get the same list; the bookkeeper, the accountant manager, sales and a jobseeker, no token and a bad token are refused", async () => {
    const first = await call("admin", list());
    expect(first.status).toBe(200);
    for (const role of SCREEN_WRITERS)
      expect(
        withoutAccountStamps(answerOf(await call(role, list()))),
        role
      ).toEqual(withoutAccountStamps(answerOf(first)));
    const refused = await refusedWrites(
      [...BEYOND_SCREEN, "js:sin"],
      (who) => call(who, list()),
      async () => true
    );
    await pin(DIR, 1, "the default list for every role", {
      staff: {
        roles: [...SCREEN_WRITERS],
        ...withoutAccountStamps(answerOf(first)),
      },
      refused,
      ...(await noTokenAnswers(list())),
    });
  });

  it("the search box and the column filters; a date; text that looks like filter syntax", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, q] of [
      ["search by e-mail", { search: "draft.one" }],
      ["search in capitals", { search: "DRAFT.ONE" }],
      ["search finds only the e-mail, not a name", { search: "Selfstart" }],
      ["e-mail filter", { emailFilter: "example" }],
      [
        "a draft with no e-mail is not found by an e-mail text",
        { emailFilter: "." },
      ],
      ["creator by name", { creatorFilter: "recruiter" }],
      ["updater by e-mail", { updaterFilter: "director" }],
      ["updated on a day", { dateFilter: "2026-11-15" }],
      ["created on a day", { createdDateFilter: "2026-11-10" }],
      ["a date that is not a date", { dateFilter: "yesterday" }],
      ["a comma", { search: "a,b" }],
      ["a bracket", { search: "(x)" }],
      ["a quote", { search: '"x"' }],
      ["a percent sign", { search: "%" }],
      ["an underscore", { search: "_" }],
      ["a text sent twice", { search: "draft", emailFilter: "x" }],
    ] as Array<[string, Record<string, string>]>)
      out[name] = brief(await call("admin", list(q)));
    await pin(DIR, 2, "the filters", out);
  });

  it("paging, and the creator and updater filters that are applied before the page is cut (inbox 43)", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, q] of [
      ["one to a page, page 1", { limit: "1" }],
      ["one to a page, page 2", { limit: "1", page: "2" }],
      ["one to a page, page 3", { limit: "1", page: "3" }],
      ["past the end", { limit: "1", page: "9" }],
      ["page 0 is page 1", { page: "0" }],
      ["page -1 is -1", { page: "-1" }],
      ["limit 0 is 10", { limit: "0" }],
      ["not numbers", { page: "abc", limit: "xyz" }],
      ["a decimal", { limit: "2.9" }],
      [
        "a creator (two drafts match) on page 1 of one",
        { limit: "1", creatorFilter: "Test Recruiter" },
      ],
      [
        "the same creator on page 2, where the second draft is",
        { limit: "1", page: "2", creatorFilter: "Test Recruiter" },
      ],
      [
        "the same creator on page 3, past the matches",
        { limit: "1", page: "3", creatorFilter: "Test Recruiter" },
      ],
      ["a creator that matches nothing", { creatorFilter: "zzz" }],
      [
        "an updater on page 1 of one",
        { limit: "1", updaterFilter: "Director" },
      ],
      [
        "an updater on page 2, past the match",
        { limit: "1", page: "2", updaterFilter: "Director" },
      ],
      [
        "a creator and an e-mail text together",
        { creatorFilter: "Test Recruiter", emailFilter: "draft.one" },
      ],
      [
        "a creator and an updater together",
        { creatorFilter: "Test Recruiter", updaterFilter: "Director" },
      ],
    ] as Array<[string, Record<string, string>]>)
      out[name] = brief(await call("admin", list(q)));
    await pin(DIR, 3, "paging and the creator and updater filters", out);
  });
});

describe("GET /api/jobseekers/drafts/:id", () => {
  it("the four roles (and the super admin) read any draft; the other staff accounts and a jobseeker (the maker too) are refused", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, id] of Object.entries(JOBSEEKER_DRAFTS)) {
      const first = await call("admin", `/api/jobseekers/drafts/${id}`);
      expect(first.status, name).toBe(200);
      for (const role of SCREEN_WRITERS)
        expect(
          answerOf(await call(role, `/api/jobseekers/drafts/${id}`)),
          `${role} ${name}`
        ).toEqual(answerOf(first));
      out[name] = answerOf(first);
    }
    out.refused = await refusedWrites(
      BEYOND_SCREEN,
      (who) =>
        call(who, `/api/jobseekers/drafts/${JOBSEEKER_DRAFTS.recruiter}`),
      async () => true
    );
    out["Casey reads her own draft"] = answerOf(
      await call(
        "js:cash",
        `/api/jobseekers/drafts/${JOBSEEKER_DRAFTS.jobseeker}`
      )
    );
    out["an id nobody has"] = answerOf(
      await call("admin", `/api/jobseekers/drafts/${NO_SUCH_ID}`)
    );
    out["not an id"] = answerOf(
      await call("admin", "/api/jobseekers/drafts/not-an-id")
    );
    await pin(DIR, 4, "read by id", {
      ...out,
      ...(await noTokenAnswers(
        `/api/jobseekers/drafts/${JOBSEEKER_DRAFTS.recruiter}`
      )),
    });
  });
});

describe("POST /api/jobseekers/drafts", () => {
  it("the four roles (and the super admin) save a draft of their own: a new one is a 201, a second save by the same account updates it (200); the bookkeeper, the accountant manager, sales and a jobseeker with no profile are refused", async () => {
    const out: Record<string, unknown> = {};
    const seededOwners = ["recruiter", "recruiter_manager"];
    let n = 0;
    for (const who of SCREEN_WRITERS) {
      const email = `r9-draft-${++n}@example.test`;
      const r = await call(who, "/api/jobseekers/drafts", {
        method: "POST",
        body: draftBody(email),
      });
      expect(r.status, `${who}: ${r.text}`).toBe(
        seededOwners.includes(who) ? 200 : 201
      );
      const again = await call(who, "/api/jobseekers/drafts", {
        method: "POST",
        body: draftBody(email, { currentStep: 4 }),
      });
      expect(again.status, `${who} again`).toBe(200);
      out[who] = { first: answerOfRun(r), second: answerOfRun(again) };
    }
    const drafts = await draftCount();
    const refused = await refusedWrites(
      [...BEYOND_SCREEN, "js:signup"],
      (who) =>
        call(who, "/api/jobseekers/drafts", {
          method: "POST",
          body: draftBody(`r9-draft-${++n}@example.test`),
        }),
      async () => (await draftCount()) === drafts
    );
    await pin(DIR, 5, "saved by each account", {
      note: "recruiter and recruiter_manager own a seeded draft, so their first save is an update",
      ...out,
      refused,
    });
    // the same account twice never makes two rows
    expect(await draftOf(STAFF_IDS.admin)).toHaveLength(1);
    expect(await draftOf(STAFF_IDS.sales)).toHaveLength(0);
  });

  it("an e-mail that a profile or another draft has is a 409, for a new draft and for an update; no e-mail is allowed; the whole body is kept as the form data", async () => {
    const out: Record<string, unknown> = {};
    const post = (
      body: unknown,
      who: Parameters<typeof call>[0] = "recruiter_director"
    ) => call(who, "/api/jobseekers/drafts", { method: "POST", body });
    out["an e-mail a seeded profile has"] = answerOf(
      await post(draftBody(JOBSEEKERS.sin.email))
    );
    out["an e-mail a seeded draft has"] = answerOf(
      await post(draftBody("draft.one@example.test"))
    );
    const ok = await post(
      draftBody("r9-draft-ok@example.test", {
        extra: { nested: [1, 2] },
        id: "x",
      })
    );
    expect(ok.status, ok.text).toBe(201);
    out["a new draft"] = answerOfRun(ok);
    out["the form data kept"] = (await draftRow(ok.json.draft.id))?.form_data;
    out["the same draft to another taken e-mail"] = answerOf(
      await post(draftBody("draft.one@example.test"))
    );
    out["no e-mail at all"] = answerOfRun(await post({ firstName: "x" }));
    out["the e-mail inside form_data is used when the top one is missing"] =
      answerOfRun(
        await post({ form_data: { email: "r9-draft-inner@example.test" } })
      );
    out["an empty body"] = answerOfRun(await post({}));
    const profile = await makeProfile("admin", "draftmail");
    out["an e-mail a made profile has, as another account"] = answerOf(
      await post(draftBody(profile.email), "superadmin")
    );
    await pin(DIR, 6, "e-mails and bodies", out);
  });
});

describe("PUT /api/jobseekers/drafts/:id", () => {
  it("the four roles (and the super admin) change another account's draft; the bookkeeper, the accountant manager and sales are refused; a jobseeker changes their own and no other", async () => {
    const out: Record<string, unknown> = {};
    const maker = await makeAccount("maker");
    const id = await jobseekerDraft(maker, "r9-put-0@example.test");
    let n = 0;
    for (const role of SCREEN_WRITERS) {
      const r = await call(role, `/api/jobseekers/drafts/${id}`, {
        method: "PUT",
        body: draftBody("r9-put-0@example.test", {
          currentStep: 3,
          changedBy: role,
        }),
      });
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const row = await draftRow(id);
      expect(row.form_data.changedBy).toBe(role);
      expect(row.created_by_user_id).toBe(maker.id);
      out[role] = answerOfRun(r);
      n++;
    }
    out.staffAnswersEqual = SCREEN_WRITERS.every(
      (r) =>
        JSON.stringify((out[r] as any).answer.draft.id) ===
        JSON.stringify((out.admin as any).answer.draft.id)
    );
    out.refused = await refusedWrites(
      BEYOND_SCREEN,
      (who) =>
        call(who, `/api/jobseekers/drafts/${id}`, {
          method: "PUT",
          body: draftBody("r9-put-0@example.test", { changedBy: who }),
        }),
      async () =>
        (await draftRow(id)).form_data.changedBy === "recruiter_director"
    );
    // the maker changes their own
    out["the maker"] = answerOfRun(
      await withToken(await maker.token(), `/api/jobseekers/drafts/${id}`, {
        method: "PUT",
        body: draftBody("r9-put-0@example.test", { currentStep: 5 }),
      })
    );
    // another jobseeker, Sam, changes it: refused and nothing changes
    out["another jobseeker"] = answerOf(
      await call("js:sin", `/api/jobseekers/drafts/${id}`, {
        method: "PUT",
        body: draftBody("r9-put-0@example.test", { currentStep: 9 }),
      })
    );
    expect((await draftRow(id)).current_step).toBe(5);
    // Casey changes her seeded draft (put back by the sweep)
    out["Casey on her seeded draft"] = answerOfRun(
      await call(
        "js:cash",
        `/api/jobseekers/drafts/${JOBSEEKER_DRAFTS.jobseeker}`,
        {
          method: "PUT",
          body: draftBody("draft.three@example.test", { currentStep: 4 }),
        }
      )
    );
    out["Casey on the recruiter's seeded draft"] = answerOf(
      await call(
        "js:cash",
        `/api/jobseekers/drafts/${JOBSEEKER_DRAFTS.recruiter}`,
        {
          method: "PUT",
          body: draftBody("draft.one@example.test"),
        }
      )
    );
    expect(n).toBe(SCREEN_WRITERS.length);
    await pin(DIR, 7, "changed by staff and by jobseekers", {
      ...out,
      ...(await noTokenAnswers(`/api/jobseekers/drafts/${id}`, {
        method: "PUT",
        body: draftBody("x@example.test"),
      })),
    });
  });

  it("the e-mail checks on a change, an id nobody has and something that is not an id", async () => {
    const out: Record<string, unknown> = {};
    const maker = await makeAccount("maker2");
    const id = await jobseekerDraft(maker, "r9-put-1@example.test");
    const put = (body: unknown, who: Parameters<typeof call>[0] = "admin") =>
      call(who, `/api/jobseekers/drafts/${id}`, { method: "PUT", body });
    out["a seeded profile's e-mail"] = answerOf(
      await put(draftBody(JOBSEEKERS.cash.email))
    );
    out["another draft's e-mail"] = answerOf(
      await put(draftBody("draft.one@example.test"))
    );
    out["its own e-mail again"] = answerOfRun(
      await put(draftBody("r9-put-1@example.test"))
    );
    out["a new e-mail"] = answerOfRun(
      await put(draftBody("r9-put-2@example.test"))
    );
    out["no e-mail clears it"] = answerOfRun(await put({ firstName: "only" }));
    out["an id nobody has"] = answerOf(
      await call("admin", `/api/jobseekers/drafts/${NO_SUCH_ID}`, {
        method: "PUT",
        body: draftBody("a@example.test"),
      })
    );
    out["an id nobody has, as a jobseeker"] = answerOf(
      await call("js:sin", `/api/jobseekers/drafts/${NO_SUCH_ID}`, {
        method: "PUT",
        body: draftBody("a@example.test"),
      })
    );
    out[
      "an id nobody has, as the bookkeeper (refused before the draft is looked up)"
    ] = answerOf(
      await call("bookkeeper", `/api/jobseekers/drafts/${NO_SUCH_ID}`, {
        method: "PUT",
        body: draftBody("a@example.test"),
      })
    );
    out["not an id"] = answerOf(
      await call("admin", "/api/jobseekers/drafts/not-an-id", {
        method: "PUT",
        body: draftBody("a@example.test"),
      })
    );
    await pin(DIR, 8, "e-mails and ids on a change", out);
  });
});

describe("DELETE /api/jobseekers/drafts/:id", () => {
  it("the four roles (and the super admin) delete any draft (the maker's, a jobseeker's); the other staff accounts and a jobseeker, even the maker, are refused and nothing is deleted", async () => {
    const out: Record<string, unknown> = {};
    const maker = await makeAccount("deleter");
    // an account has one draft: the one it had is gone before the next is made
    const mk = async (email: string) => jobseekerDraft(maker, email);
    let n = 0;
    for (const role of SCREEN_WRITERS) {
      // an account has one draft: delete and make the next one
      const id = await mk(`r9-del-${++n}@example.test`);
      const r = await call(role, `/api/jobseekers/drafts/${id}`, {
        method: "DELETE",
      });
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      expect(await draftRow(id)).toBeNull();
      out[role] = {
        status: r.status,
        answer: {
          ...r.json,
          deletedId: r.json.deletedId === id ? "<the id>" : r.json.deletedId,
        },
      };
    }
    for (const role of SCREEN_WRITERS)
      expect(out[role], role).toEqual(out.admin);
    const keep = await mk("r9-del-keep@example.test");
    const asMaker = await withToken(
      await maker.token(),
      `/api/jobseekers/drafts/${keep}`,
      { method: "DELETE" }
    );
    const asOther = await call("js:sin", `/api/jobseekers/drafts/${keep}`, {
      method: "DELETE",
    });
    expect(asMaker.status).toBe(403);
    expect(asOther.status).toBe(403);
    expect(await draftRow(keep)).not.toBeNull();
    out.refused = {
      ...(await refusedWrites(
        BEYOND_SCREEN,
        (who) =>
          call(who, `/api/jobseekers/drafts/${keep}`, { method: "DELETE" }),
        async () => (await draftRow(keep)) !== null
      )),
      maker: answerOf(asMaker),
      another: answerOf(asOther),
    };
    out["an id nobody has"] = answerOf(
      await call("admin", `/api/jobseekers/drafts/${NO_SUCH_ID}`, {
        method: "DELETE",
      })
    );
    out["not an id"] = answerOf(
      await call("admin", "/api/jobseekers/drafts/not-an-id", {
        method: "DELETE",
      })
    );
    const n0 = await draftCount();
    await pin(DIR, 9, "deleted by each staff account", {
      ...out,
      ...(await noTokenAnswers(`/api/jobseekers/drafts/${keep}`, {
        method: "DELETE",
      })),
    });
    expect(await draftCount()).toBe(n0);
    expect(await profileRow(NO_SUCH_ID)).toBeNull();
  });
});
