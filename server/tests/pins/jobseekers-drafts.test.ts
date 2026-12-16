// API pins for the drafts of the Create Profile form that staff and jobseekers keep on the server (R-9, recorded on the
// code as it is, before the split): the five routes of /api/jobseekers/drafts.
//
//   GET /drafts, GET /drafts/:id, DELETE /drafts/:id   `isAdminOrRecruiter`: all eight staff accounts, a jobseeker 403.
//   POST /drafts, PUT /drafts/:id                      no role check on the route. POST saves the caller's one draft (an
//     account has at most one: a second POST updates it); PUT lets in staff and the draft's owner or maker.
//
// The screens: the Drafts page and the staff Create Profile form are for admin, recruiter, recruiter manager and director;
// a jobseeker's own Create Profile form saves through `PUT /api/profile/draft` (see profile-draft.test.ts). So the
// bookkeeper, the accountant manager and sales can save and change drafts through the API (inbox 158).
// Inbox 43: the creator and updater filters of the list are applied after the page was cut, so a page can be short or empty
// while the filtered total (a count of that page) is wrong; pinned as it is.
//
// Three drafts are seeded (recruiter's, recruiter manager's, Casey's): saving a draft as one of those owners changes the
// seeded row, so the sweep writes the three back. Everything else is made here and removed.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  ALL_STAFF,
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
  it("every staff account gets the same list (sales too); a jobseeker, no token and a bad token are refused", async () => {
    const first = await call("admin", list());
    expect(first.status).toBe(200);
    for (const role of ALL_STAFF)
      expect(
        withoutAccountStamps(answerOf(await call(role, list()))),
        role
      ).toEqual(withoutAccountStamps(answerOf(first)));
    const refused = answerOf(await call("js:sin", list()));
    expect(refused.status).toBe(403);
    await pin(DIR, 1, "the default list for every role", {
      staff: {
        roles: [...ALL_STAFF],
        ...withoutAccountStamps(answerOf(first)),
      },
      refused: { jobseeker: refused },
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

  it("paging, and the creator and updater filters that are applied after the page is cut (inbox 43)", async () => {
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
        "a creator on page 1 of one",
        { limit: "1", creatorFilter: "Test Recruiter" },
      ],
      [
        "the same creator on page 3, where the draft is",
        { limit: "1", page: "3", creatorFilter: "Test Recruiter" },
      ],
      ["a creator that matches nothing", { creatorFilter: "zzz" }],
      [
        "an updater on page 2 of one",
        { limit: "1", page: "2", updaterFilter: "Director" },
      ],
    ] as Array<[string, Record<string, string>]>)
      out[name] = brief(await call("admin", list(q)));
    await pin(DIR, 3, "paging and the late filters", out);
  });
});

describe("GET /api/jobseekers/drafts/:id", () => {
  it("every staff account reads any draft; a jobseeker (the maker too) is refused", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, id] of Object.entries(JOBSEEKER_DRAFTS)) {
      const first = await call("admin", `/api/jobseekers/drafts/${id}`);
      expect(first.status, name).toBe(200);
      for (const role of ALL_STAFF)
        expect(
          answerOf(await call(role, `/api/jobseekers/drafts/${id}`)),
          `${role} ${name}`
        ).toEqual(answerOf(first));
      out[name] = answerOf(first);
    }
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
  it("every staff account and a jobseeker with no profile saves a draft of their own: a new one is a 201, a second save by the same account updates it (200)", async () => {
    const out: Record<string, unknown> = {};
    const seededOwners = ["recruiter", "recruiter_manager"];
    let n = 0;
    for (const who of [...ALL_STAFF, "js:signup"] as const) {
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
    await pin(DIR, 5, "saved by each account", {
      beyondTheScreens: [...BEYOND_SCREEN],
      note: "recruiter and recruiter_manager own a seeded draft, so their first save is an update",
      ...out,
    });
    // the same account twice never makes two rows
    expect(await draftOf(STAFF_IDS.sales)).toHaveLength(1);
  });

  it("an e-mail that a profile or another draft has is a 409, for a new draft and for an update; no e-mail is allowed; the whole body is kept as the form data", async () => {
    const out: Record<string, unknown> = {};
    const owner = await makeAccount("draftowner");
    const t = await owner.token();
    const post = (body: unknown, token = t) =>
      withToken(token, "/api/jobseekers/drafts", { method: "POST", body });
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
      await call("sales", "/api/jobseekers/drafts", {
        method: "POST",
        body: draftBody(profile.email),
      })
    );
    await pin(DIR, 6, "e-mails and bodies", out);
  });
});

describe("PUT /api/jobseekers/drafts/:id", () => {
  it("every staff account changes another account's draft (the bookkeeper, the accountant manager and sales too); a jobseeker changes their own and no other", async () => {
    const out: Record<string, unknown> = {};
    const maker = await makeAccount("maker");
    const made = await withToken(
      await maker.token(),
      "/api/jobseekers/drafts",
      {
        method: "POST",
        body: draftBody("r9-put-0@example.test"),
      }
    );
    expect(made.status, made.text).toBe(201);
    const id = made.json.draft.id;
    let n = 0;
    for (const role of ALL_STAFF) {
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
    out.staffAnswersEqual = ALL_STAFF.every(
      (r) =>
        JSON.stringify((out[r] as any).answer.draft.id) ===
        JSON.stringify((out.admin as any).answer.draft.id)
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
    expect(n).toBe(8);
    await pin(DIR, 7, "changed by staff and by jobseekers", {
      beyondTheScreens: [...BEYOND_SCREEN],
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
    const made = await withToken(
      await maker.token(),
      "/api/jobseekers/drafts",
      {
        method: "POST",
        body: draftBody("r9-put-1@example.test"),
      }
    );
    const id = made.json.draft.id;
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
  it("every staff account deletes any draft (the maker's, a jobseeker's); a jobseeker, even the maker, is refused and nothing is deleted", async () => {
    const out: Record<string, unknown> = {};
    const maker = await makeAccount("deleter");
    const mk = async (email: string) => {
      const r = await withToken(await maker.token(), "/api/jobseekers/drafts", {
        method: "POST",
        body: draftBody(email),
      });
      return r.json.draft.id as string;
    };
    let n = 0;
    for (const role of ALL_STAFF) {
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
    for (const role of ALL_STAFF) expect(out[role], role).toEqual(out.admin);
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
    out.refused = { maker: answerOf(asMaker), another: answerOf(asOther) };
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
      beyondTheScreens: [...BEYOND_SCREEN],
      ...out,
      ...(await noTokenAnswers(`/api/jobseekers/drafts/${keep}`, {
        method: "DELETE",
      })),
    });
    expect(await draftCount()).toBe(n0);
    expect(await profileRow(NO_SUCH_ID)).toBeNull();
  });
});
