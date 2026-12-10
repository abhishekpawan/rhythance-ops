// API pins for the five draft routes (R-8, recorded on the code as it is, before the split), mounted at
// /api/positions/draft before /api/positions, so "draft" is never read as a position id:
//   GET /api/positions/draft        every draft of everybody, with who made and who last changed it
//   GET /api/positions/draft/:id    one draft, any staff account (drafts are shared, inbox 129)
//   POST /api/positions/draft       save a new draft (nothing is required)
//   PUT /api/positions/draft/:id    save over a draft: the three screen roles, whoever made it; the maker stays
//   DELETE /api/positions/draft/:id delete a draft: any staff account, whoever made it
//
// The reads and the delete are `authorizeRoles(["admin", "recruiter"])`: all eight staff accounts are let in; a jobseeker
// gets 403. The two saves (POST, PUT) are `authorizeExactRoles` with the three roles the screens offer Draft Positions to
// (admin, recruiter manager and recruiter director; the super admin is an admin): the recruiter, the bookkeeper, the
// accountant manager, sales and a jobseeker get 403 and nothing is stored (since DEV-11, inbox 126). Drafts are shared
// (inbox 129, R-8b): whoever a route lets in reads, saves over and deletes any draft; the maker stays the person who
// made it, and the one who last saved is the caller.
//
// Writes only on drafts this file makes (title "R8 ..."), removed in `beforeAll` and `afterAll`; the three seeded drafts
// are never written (`seededState` proves it).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAFF } from "../support/api";
import { matrix, noTokenAnswers, pin, STAFF_ROLES } from "./module-helpers";
import {
  ALL_STAFF,
  ask,
  BEYOND_SCREEN,
  Body,
  call,
  CLIENT,
  DRAFT,
  draftCount,
  draftRow,
  generic,
  makeDraft,
  NO_SUCH_ID,
  nextTitle,
  NOTE,
  positionActivity,
  refusedWrites,
  seededState,
  stampless,
  SCREEN_WRITERS,
  sweepPositions,
  answerOfRun,
  positionBody,
} from "./position-helpers";

const LIST = "api-position-drafts-list";
const ONE = "api-position-drafts-get";
const CREATE = "api-position-drafts-create";
const UPDATE = "api-position-drafts-update";
const DELETE = "api-position-drafts-delete";
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
/**
 * What the Create Position form sends when a person saves a draft: the form's values as they are (the subcategory fields
 * empty, the form's own flag, which the route drops) and `isDraft`. `isSubcategory` is not a column of the drafts table:
 * the form never sends it for a draft (a body with it is a 500).
 */
const draftBody = (title: string, over: Body = {}) => ({
  ...positionBody(title),
  isSubcategory: undefined,
  isSubcategoryForm: false,
  subcategoryPosition: [],
  subcategoryPositionDetails: [],
  isDraft: true,
  ...over,
});
const post = (who: Parameters<typeof call>[0], body: unknown) =>
  call(who, "/api/positions/draft", { method: "POST", body });
const put = (who: Parameters<typeof call>[0], id: string, body: unknown) =>
  call(who, `/api/positions/draft/${id}`, { method: "PUT", body });
const del = (who: Parameters<typeof call>[0], id: string) =>
  call(who, `/api/positions/draft/${id}`, { method: "DELETE" });

beforeAll(sweepPositions);
afterAll(sweepPositions);

const plain = (x: any) =>
  x && {
    ...generic(x),
    title: x.title ? "<title>" : x.title,
    position_code: x.position_code ? "<code>" : x.position_code,
  };

describe("GET /api/positions/draft", () => {
  it("every staff account gets the same list, the newest change first, with who made and who last changed each draft; a jobseeker, no token and a bad token are refused", async () => {
    const out = await matrix("/api/positions/draft", STAFF_ROLES, {
      fixedClock: true,
    });
    expect(out.refused.jobseeker.status).toBe(403);
    await pin(LIST, 1, "the default list for every role", {
      ...out,
      ...(await noTokenAnswers("/api/positions/draft")),
    });
  });

  it("the search box and each column filter, the two dates, the maker and the last editor", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["search: title", { search: "cashier" }],
      ["search: code", { search: "PWD" }],
      ["search: client", { search: "northwind" }],
      ["search: nothing", { search: "zzz" }],
      ["search: spaces", { search: "   " }],
      ["title", { titleFilter: "forklift" }],
      ["client", { clientFilter: "pacific" }],
      ["position id (the code)", { positionIdFilter: "PWD" }],
      ["position code (the number)", { positionCodeFilter: "1" }],
      ["last changed on a day", { dateFilter: "2026-11-12" }],
      ["created on a day", { createdDateFilter: "2026-11-10" }],
      ["start date on a day", { startDateFilter: "2027-01-10" }],
      ["maker (kept after the page is cut)", { creatorFilter: "recruiter" }],
      ["maker by e-mail", { creatorFilter: "admin@example" }],
      ["last editor", { updaterFilter: "manager" }],
      [
        "a filter and the search box",
        { search: "draft", clientFilter: "pacific" },
      ],
      ["a filter that matches nothing", { titleFilter: "zzz" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(`/api/positions/draft?${qs(q)}`);
    await pin(LIST, 2, "search and filters", out);
  });

  it("paging: pages of one, past the last page, and the values the server falls back from", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["page 1 of 3", { limit: "1" }],
      ["page 2 of 3", { limit: "1", page: "2" }],
      ["page 3 of 3", { limit: "1", page: "3" }],
      ["page 4, past the end", { limit: "1", page: "4" }],
      [
        "a maker filter and a page",
        { limit: "1", page: "2", creatorFilter: "test" },
      ],
      ["page 0 is page 1", { page: "0" }],
      ["a negative page", { page: "-1", limit: "1" }],
      ["limit 0 is 10", { limit: "0" }],
      ["a negative limit", { limit: "-2" }],
      ["limit not a number is 10", { limit: "abc" }],
      ["page not a number is 1", { page: "abc" }],
      ["a decimal limit", { limit: "1.9" }],
      ["a very large limit", { limit: "100000000" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(`/api/positions/draft?${qs(q)}`);
    await pin(LIST, 3, "paging", out);
  });

  it("text made to look like a filter is matched as text, a date that is not a date is ignored (inbox 137)", async () => {
    const texts: Array<[string, string]> = [
      ["a comma", "a,b"],
      ["a comma and a filter written into the text", "zzz,id.not.is.null"],
      ["a percent sign", "%"],
      ["an underscore", "_"],
      ["an opening bracket", "("],
      ["a double quote", '"'],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, term] of texts) {
      out[`search: ${name}`] = await ask(
        `/api/positions/draft?${qs({ search: term })}`
      );
      out[`title filter: ${name}`] = await ask(
        `/api/positions/draft?${qs({ titleFilter: term })}`
      );
    }
    for (const key of ["dateFilter", "createdDateFilter", "startDateFilter"])
      out[`${key} that is not a date`] = await ask(
        `/api/positions/draft?${qs({ [key]: "not-a-date" })}`
      );
    await pin(LIST, 4, "text and dates", out);
  });
});

describe("GET /api/positions/draft/:id", () => {
  it("every staff account reads the recruiter's draft (drafts are shared); a jobseeker gets 403 at the door", async () => {
    const out: Record<string, unknown> = {};
    for (const role of [...ALL_STAFF])
      out[role] = await ask(`/api/positions/draft/${DRAFT.recruiter}`, role);
    for (const role of ALL_STAFF)
      expect((out[role] as any).status, role).toBe(200);
    await pin(ONE, 1, "one draft, by every role", {
      ...out,
      jobseeker: await ask(
        `/api/positions/draft/${DRAFT.recruiter}`,
        "jobseeker"
      ),
      ...(await noTokenAnswers(`/api/positions/draft/${DRAFT.recruiter}`)),
    });
  });

  it("each seeded draft; a draft nobody has is a 404; not an id is a 500", async () => {
    await pin(ONE, 2, "the makers' own drafts and what is missing", {
      "the recruiter's": await ask(
        `/api/positions/draft/${DRAFT.recruiter}`,
        "recruiter"
      ),
      "the manager's, with no client": await ask(
        `/api/positions/draft/${DRAFT.manager}`,
        "recruiter_manager"
      ),
      "the admin's": await ask(`/api/positions/draft/${DRAFT.admin}`, "admin"),
      "no such draft": await ask(`/api/positions/draft/${NO_SUCH_ID}`),
      "not an id": await ask("/api/positions/draft/not-an-id"),
      "a position id": await ask(
        `/api/positions/draft/00000000-0000-4000-8000-000000000031`
      ),
    });
  });
});

describe("POST /api/positions/draft", () => {
  it("the roles of the screen (and the super admin) save a draft the same way, the maker is the caller; the other staff accounts and a jobseeker are refused and nothing is stored", async () => {
    const out: Record<string, any> = {};
    for (const role of SCREEN_WRITERS) {
      const r = await post(
        role,
        draftBody(nextTitle("role"), { positionCode: "R8DRAFT" })
      );
      expect(r.status, `${role}: ${r.text}`).toBe(201);
      const row = await draftRow(r.json.draft.id);
      expect(row.created_by_user_id, role).toBe(STAFF[role].id);
      out[role] = {
        status: r.status,
        message: r.json.message,
        draft: plain(r.json.draft),
        row: plain(row),
        lastUpdatedIsTheDraftsOwn:
          r.json.lastUpdated === r.json.draft.last_updated,
      };
    }
    for (const role of SCREEN_WRITERS)
      expect(out[role], role).toEqual(out.admin);
    const before = await draftCount();
    const refused = await refusedWrites(
      [...BEYOND_SCREEN, "jobseeker"],
      (who) => post(who, { title: nextTitle("refused") }),
      async () => (await draftCount()) === before
    );
    await pin(CREATE, 1, "saved by each staff role", {
      roles: [...SCREEN_WRITERS],
      ...out.admin,
      refused,
      ...(await noTokenAnswers("/api/positions/draft", {
        method: "POST",
        body: { title: "R8" },
      })),
    });
  });

  it("nothing is required, the client is checked, the form's booleans and empty dates are stored as sent", async () => {
    const before = await draftCount();
    const out: Record<string, unknown> = {
      "an empty body": answerOfRun(await post("admin", {})),
      "only a title": answerOfRun(
        await post("admin", { title: nextTitle("t") })
      ),
      "a client": answerOfRun(
        await post("admin", { title: nextTitle("c"), client: CLIENT.pacific })
      ),
      "a client nobody has": answerOfRun(
        await post("admin", { title: nextTitle("c"), client: NO_SUCH_ID })
      ),
      "a client that is not an id": answerOfRun(
        await post("admin", { title: nextTitle("c"), client: "not-an-id" })
      ),
      "the client's name sent is dropped": answerOfRun(
        await post("admin", {
          title: nextTitle("c"),
          client: CLIENT.quebec,
          clientName: "Another Name",
        })
      ),
      "empty dates": answerOfRun(
        await post("admin", {
          title: nextTitle("d"),
          startDate: "",
          endDate: "",
          projCompDate: "",
        })
      ),
      "dates as sent": answerOfRun(
        await post("admin", {
          title: nextTitle("d"),
          startDate: "2027-02-01",
          endDate: "2027-01-01",
        })
      ),
      "numberOfPositions as text": answerOfRun(
        await post("admin", { title: nextTitle("n"), numberOfPositions: "3" })
      ),
      "numberOfPositions that is not a number": answerOfRun(
        await post("admin", {
          title: nextTitle("n"),
          numberOfPositions: "many",
        })
      ),
      "the form's own flag is dropped": answerOfRun(
        await post("admin", { title: nextTitle("f"), isSubcategoryForm: true })
      ),
      "a field that is not a column is dropped": answerOfRun(
        await post("admin", { title: nextTitle("b"), bogus: 1 })
      ),
      "isSubcategory is not a draft's column: dropped": answerOfRun(
        await post("admin", { title: nextTitle("b"), isSubcategory: false })
      ),
      "what a position carries (a copy of one) is dropped": await (async () => {
        const r = await post("admin", {
          title: nextTitle("p"),
          assignedJobseekers: [STAFF.sales.id],
          jobEmbedding: "[1,2]",
          isPrimarySubcategory: true,
          isSubcategory: true,
          createdAt: "2020-01-01T00:00:00Z",
          subcategoryGroupId: "00000000-0000-4000-8000-0000000000f5",
        });
        const row = await draftRow(r.json?.draft?.id);
        return {
          status: r.status,
          createdAtIsTheServers: !String(row?.created_at).startsWith("2020-"),
          subcategoryGroupId: row?.subcategory_group_id,
        };
      })(),
      "the body names the id and the maker (both are replaced)": answerOfRun(
        await post("admin", {
          title: nextTitle("i"),
          id: "00000000-0000-4000-8000-0000000000f2",
          createdByUserId: STAFF.sales.id,
        })
      ),
    };
    const plainOut = JSON.parse(
      JSON.stringify(out, (k, v) =>
        k === "title" && typeof v === "string" && v.startsWith("R8 ")
          ? "<title>"
          : v
      )
    );
    expect(await draftCount()).toBeGreaterThan(before);
    await pin(CREATE, 2, "what a draft is made of", plainOut);
  });

  it("the server logs nothing for a draft save (the action type is not in the table) and the seeded drafts are as they were", async () => {
    const before = await seededState();
    await sweepPositions();
    await post("recruiter_manager", {
      title: "R8 logged draft",
      client: CLIENT.pacific,
      city: "Vancouver",
      province: "BC",
      numberOfPositions: 2,
    });
    // the three draft action types are not in the table of action types, so the logger writes no line (inbox 130)
    const lines = await positionActivity();
    expect(lines).toEqual([]);
    await pin(CREATE, 3, "the activity line", { lines });
    expect(await seededState()).toEqual(before);
  });
});

describe("PUT /api/positions/draft/:id", () => {
  it("the roles of the screen (and the super admin) save over a draft, whoever made it, and the maker stays; the other staff accounts and a jobseeker are refused and the draft is as it was", async () => {
    const out: Record<string, any> = {};
    for (const role of SCREEN_WRITERS) {
      const made = await makeDraft(
        role === "admin" ? "recruiter_manager" : "admin",
        "own"
      );
      const r = await put(role, made.id, {
        title: nextTitle("edited"),
        city: "Ottawa",
        notes: NOTE,
      });
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const row = await draftRow(made.id);
      expect(row.updated_by_user_id, role).toBe(STAFF[role].id);
      expect(row.created_by_user_id, role).not.toBe(STAFF[role].id);
      out[role] = {
        status: r.status,
        message: r.json.message,
        draft: plain(r.json.draft),
        row: plain(row),
      };
    }
    for (const role of SCREEN_WRITERS)
      expect(out[role], role).toEqual(out.admin);
    const target = await makeDraft("admin", "js");
    const refused = await refusedWrites(
      [...BEYOND_SCREEN, "jobseeker"],
      (who) => put(who, target.id, { city: "Hacked" }),
      async () => (await draftRow(target.id)).city === null
    );
    await pin(UPDATE, 1, "saved over by each staff role", {
      roles: [...SCREEN_WRITERS],
      ...out.admin,
      refused,
      ...(await noTokenAnswers(`/api/positions/draft/${target.id}`, {
        method: "PUT",
        body: { city: "x" },
      })),
    });
  });

  it("a draft nobody has is a 404, a client nobody has a 400, not an id a 500; the body replaces what it names; `PUT /api/positions/draft` with no id is the position route", async () => {
    const made = await makeDraft("admin", "chg", {
      client: CLIENT.northwind,
      city: "Toronto",
      province: "ON",
    });
    const before = await draftRow(made.id);
    const kept = await put("admin", made.id, { title: nextTitle("kept") });
    const after = await draftRow(made.id);
    const seeded = await seededState();
    const out: Record<string, unknown> = {
      "no such draft": answerOfRun(
        await put("admin", NO_SUCH_ID, { title: "x" })
      ),
      "not an id": answerOfRun(await put("admin", "not-an-id", { title: "x" })),
      "a client nobody has": answerOfRun(
        await put("admin", made.id, { client: NO_SUCH_ID })
      ),
      "a column that does not exist is dropped": answerOfRun(
        await put("admin", made.id, { bogus: 1 })
      ),
      "isSubcategory is not a draft's column: dropped": answerOfRun(
        await put("admin", made.id, { isSubcategory: false })
      ),
      "what a draft opened again sends back is ignored": await (async () => {
        const row = await draftRow(made.id);
        const r = await put("admin", made.id, {
          id: made.id,
          clientName: "Another Name",
          createdAt: "2020-01-01T00:00:00Z",
          createdByUserId: STAFF.sales.id,
          updatedAt: "2020-01-01T00:00:00Z",
          updatedByUserId: STAFF.sales.id,
          lastUpdated: "2020-01-01T00:00:00Z",
          subcategoryGroupId: "00000000-0000-4000-8000-0000000000f5",
          notes: NOTE,
        });
        const after = await draftRow(made.id);
        return {
          status: r.status,
          createdAtKept: after.created_at === row.created_at,
          makerKept: after.created_by_user_id === row.created_by_user_id,
          stampsAreTheServers: [after.updated_at, after.last_updated].every(
            (t) => !String(t).startsWith("2020-")
          ),
          lastSavedBy: after.updated_by_user_id === STAFF.admin.id,
          subcategoryGroupId: after.subcategory_group_id,
        };
      })(),
      "the body names the maker: ignored, the maker stays": await (async () => {
        const camel = await put("recruiter_manager", made.id, {
          createdByUserId: STAFF.sales.id,
        });
        const snake = await put("recruiter_manager", made.id, {
          created_by_user_id: STAFF.sales.id,
        });
        const row = await draftRow(made.id);
        const roleOf = (id: string) =>
          Object.keys(STAFF).find((r) => STAFF[r].id === id);
        return {
          camel: camel.status,
          snake: snake.status,
          madeBy: roleOf(row.created_by_user_id),
          lastSavedBy: roleOf(row.updated_by_user_id),
        };
      })(),
      "the body names another id (inbox 128)": await (async () => {
        const other = "00000000-0000-4000-8000-0000000000f3";
        const moving = await makeDraft("admin", "key");
        const r = await put("admin", moving.id, {
          id: other,
          title: "R8 moved",
        });
        return {
          status: r.status,
          theRowKeepsItsKey: (await draftRow(moving.id)) !== null,
          aRowHasTheNewKey: (await draftRow(other)) !== null,
        };
      })(),
      "only a title: what else is kept": {
        status: kept.status,
        kept: ["client", "city", "province", "client_name"].map((k) => [
          k,
          before[k] === after[k],
        ]),
      },
      "the client changed: the name follows": await (async () => {
        const r = await put("admin", made.id, { client: CLIENT.quebec });
        return {
          status: r.status,
          clientName: (await draftRow(made.id)).client_name,
        };
      })(),
      "no id at all: the position route answers": answerOfRun(
        await call("admin", "/api/positions/draft", {
          method: "PUT",
          body: { title: "x" },
        })
      ),
    };
    expect(seeded.drafts.length).toBe(3);
    const plainOut = JSON.parse(
      JSON.stringify(out, (k, v) =>
        k === "title" && typeof v === "string" && v.startsWith("R8 ")
          ? "<title>"
          : v
      )
    );
    await pin(UPDATE, 2, "what is refused and what is kept", plainOut);
  });

  it("the server logs nothing for a draft save-over, and the seeded drafts are as they were", async () => {
    const before = await seededState();
    await sweepPositions();
    const made = await makeDraft("admin", "log");
    await put("recruiter_manager", made.id, {
      title: "R8 logged again",
      client: CLIENT.pacific,
      city: "Vancouver",
      province: "BC",
    });
    const lines = await positionActivity();
    expect(lines).toEqual([]);
    await pin(UPDATE, 3, "the activity line", { lines });
    expect(await seededState()).toEqual(before);
  });
});

describe("DELETE /api/positions/draft/:id", () => {
  it("every staff account deletes its own draft and someone else's (drafts are shared); a jobseeker gets 403 at the door", async () => {
    const out: Record<string, unknown> = {};
    for (const role of ALL_STAFF) {
      const mine = await makeDraft(role, "del");
      const others = await makeDraft(
        role === "admin" ? "recruiter" : "admin",
        "del"
      );
      const own = await del(role, mine.id);
      expect(own.status, `${role}: ${own.text}`).toBe(200);
      expect(await draftRow(mine.id)).toBeNull();
      const notMine = await del(role, others.id);
      expect(notMine.status, `${role}: ${notMine.text}`).toBe(200);
      expect(await draftRow(others.id), role).toBeNull();
      out[role] = {
        own: { status: own.status, answer: { ...own.json, deletedId: "<id>" } },
        someoneElses: {
          status: notMine.status,
          answer: { ...notMine.json, deletedId: "<id>" },
        },
      };
    }
    for (const role of ALL_STAFF) expect(out[role], role).toEqual(out.admin);
    const target = await makeDraft("admin", "js");
    await pin(DELETE, 1, "deleted by any staff role", {
      roles: [...ALL_STAFF],
      ...(out.admin as object),
      jobseeker: answerOfRun(await del("jobseeker", target.id)),
      ...(await noTokenAnswers(`/api/positions/draft/${target.id}`, {
        method: "DELETE",
      })),
    });
    expect(await draftRow(target.id), "the jobseeker's refusal").not.toBeNull();
  });

  it("a draft nobody has is a 404, not an id a 500; the server logs nothing for the delete; the seeded drafts are as they were", async () => {
    const before = await seededState();
    await sweepPositions();
    const made = await makeDraft("recruiter", "log", {
      client: CLIENT.pacific,
      city: "Vancouver",
      province: "BC",
    });
    expect((await del("recruiter", made.id)).status).toBe(200);
    const lines = await positionActivity();
    expect(lines).toEqual([]);
    await pin(DELETE, 2, "what is refused and the activity line", {
      "no such draft": answerOfRun(await del("admin", NO_SUCH_ID)),
      "not an id": answerOfRun(await del("admin", "not-an-id")),
      lines,
    });
    expect(await seededState()).toEqual(before);
    expect(stampless(before.drafts.map((d) => d.id))).toHaveLength(3);
  });
});

export type { Body };
