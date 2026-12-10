// API pins for the four position reads that need no other row (R-8, recorded on the code as it is, before the split):
//   GET /api/positions                      the list: the search box and the column filters
//   GET /api/positions/client/:clientId     the same list for one client
//   GET /api/positions/:id                  one position
//   GET /api/positions/generate-code/:id    the next position code of a client
//
// All four are `authorizeRoles(["admin", "recruiter"])`: every one of the eight staff accounts is let in (the screens
// show the list to seven of them), a jobseeker is refused with a 403. The list and the single read also look at the
// position's assignments and write `assigned_jobseekers` back when it differs (a read that writes: pinned as it is,
// the seed's value is put back by the file that ends). The reads that depend on "now" run on the server whose clock
// stands still. Writes only on the rows this file makes (title "R8 ...").
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { matrix, noTokenAnswers, pin, STAFF_ROLES } from "./module-helpers";
import { makeClient, sweepClients } from "./client-helpers";
import {
  ask,
  CLIENT,
  makePosition,
  patch,
  NO_SUCH_ID,
  POSITION,
  positionCount,
  sweepPositions,
} from "./position-helpers";

const LIST = "api-positions-list";
const BYCLIENT = "api-positions-by-client";
const ONE = "api-positions-get";
const CODE = "api-positions-generate-code";

const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
const sweep = async () => {
  await sweepPositions();
  await sweepClients();
};
beforeAll(sweep);
afterAll(sweep);

describe("GET /api/positions", () => {
  it("every staff account gets the same list, the newest position first, a subcategory row left out; a jobseeker, no token and a bad token are refused", async () => {
    const out = await matrix("/api/positions", STAFF_ROLES, {
      fixedClock: true,
    });
    expect(out.refused.jobseeker.status).toBe(403);
    await pin(LIST, 1, "the default list for every role", {
      ...out,
      ...(await noTokenAnswers("/api/positions")),
    });
  });

  it("the search box looks in code, number, title, city, province, term, type, category, experience and client", async () => {
    const cases: Array<[string, string]> = [
      ["position code", "NW00"],
      ["title", "forklift"],
      ["city", "vancouver"],
      ["province", "QC"],
      ["employment term", "temporary"],
      ["employment type", "part"],
      ["category", "food"],
      ["experience", "1 year"],
      ["client name", "prairie"],
      ["spaces around the text", "  Loader  "],
      ["only spaces", "   "],
      ["nothing matches", "no-such-position"],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, term] of cases)
      out[name] = await ask(`/api/positions?${qs({ search: term })}`);
    await pin(LIST, 2, "the search box", out);
  });

  it("each column filter, and some of them together", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["position code", { positionIdFilter: "NW00" }],
      ["position number (the seed has none)", { positionNumberFilter: "1" }],
      ["title", { titleFilter: "ware" }],
      ["client", { clientFilter: "test logistics" }],
      ["location (city or province)", { locationFilter: "on" }],
      ["employment term", { employmentTermFilter: "Temporary" }],
      ["employment term all", { employmentTermFilter: "all" }],
      ["employment type", { employmentTypeFilter: "Part-time" }],
      ["category", { positionCategoryFilter: "Warehouse" }],
      ["experience", { experienceFilter: "1 year" }],
      ["on the job portal: true", { showOnPortalFilter: "true" }],
      ["on the job portal: Yes", { showOnPortalFilter: "Yes" }],
      ["on the job portal: false", { showOnPortalFilter: "false" }],
      [
        "on the job portal: anything else is false",
        { showOnPortalFilter: "x" },
      ],
      ["start date (one day)", { dateFilter: "2026-09-01" }],
      ["start date with a time", { dateFilter: "2026-09-15T23:00:00Z" }],
      ["subcategory only", { isSubcategoryFilter: "true" }],
      [
        "subcategory only, with every sibling",
        { isSubcategoryFilter: "true", showAllSiblings: "true" },
      ],
      ["not subcategory", { isSubcategoryFilter: "false" }],
      ["subcategory all", { isSubcategoryFilter: "all" }],
      ["every sibling shown", { showAllSiblings: "true" }],
      [
        "category and client",
        { positionCategoryFilter: "Warehouse", clientFilter: "northwind" },
      ],
      ["a filter and the search box", { search: "Test", titleFilter: "o" }],
      ["a filter that matches nothing", { titleFilter: "zzz" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(`/api/positions?${qs(q)}`);
    await pin(LIST, 3, "the column filters", out);
  });

  it("paging: pages of two, past the last page, and the values the server falls back from", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["page 1 of 3", { page: "1", limit: "2" }],
      ["page 2 of 3", { page: "2", limit: "2" }],
      ["page 3, the last", { page: "3", limit: "2" }],
      ["page 4, past the end", { page: "4", limit: "2" }],
      [
        "a filter and paging",
        { employmentTypeFilter: "Full-time", limit: "2", page: "2" },
      ],
      ["limit 1", { limit: "1" }],
      ["a limit larger than the table", { limit: "500" }],
      ["page 0", { page: "0", limit: "2" }],
      ["a negative page", { page: "-1", limit: "2" }],
      ["limit 0", { limit: "0" }],
      ["a negative limit", { limit: "-3" }],
      ["limit not a number", { limit: "abc" }],
      ["page not a number", { page: "abc" }],
      ["a decimal limit", { limit: "2.9" }],
      ["a page and a limit sent empty", { page: "", limit: "" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(`/api/positions?${qs(q)}`);
    await pin(LIST, 4, "paging", out);
  });

  it("text made to look like a filter is matched as text, a date that is not a date is ignored, a parameter sent twice counts as empty (inbox 137)", async () => {
    // the text is matched as text (R-8b step 2c): a comma, a bracket, a quote or a percent sign is part of the text and
    // changes nothing about what the database is asked; `positions-search-values.test.ts` works the expected rows out
    const texts: Array<[string, string]> = [
      ["a comma", "a,b"],
      ["a comma and a filter written into the text", "zzz,id.not.is.null"],
      ["a percent sign", "%"],
      ["an underscore", "_"],
      ["an opening bracket", "("],
      ["a closing bracket", ")"],
      ["a double quote", '"'],
      ["a backslash", "\\"],
      ["an asterisk", "*"],
      ["a dot", "."],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, term] of texts) {
      out[`search: ${name}`] = await ask(
        `/api/positions?${qs({ search: term })}`
      );
      out[`title filter: ${name}`] = await ask(
        `/api/positions?${qs({ titleFilter: term })}`
      );
      out[`location filter: ${name}`] = await ask(
        `/api/positions?${qs({ locationFilter: term })}`
      );
    }
    out["a start date that is not a date"] = await ask(
      `/api/positions?${qs({ dateFilter: "not-a-date" })}`
    );
    out["a parameter sent twice"] = await ask(
      "/api/positions?search=Loader&search=Driver"
    );
    await pin(LIST, 5, "text and dates", out);
  });
});

describe("GET /api/positions/client/:clientId", () => {
  it("every staff account reads a client's positions the same way (the inactive flag from the stopped clock); a jobseeker is refused", async () => {
    const out = await matrix(
      `/api/positions/client/${CLIENT.northwind}`,
      STAFF_ROLES,
      { fixedClock: true }
    );
    expect(out.refused.jobseeker.status).toBe(403);
    const others: Record<string, unknown> = {};
    for (const [name, id] of Object.entries(CLIENT))
      others[name] = await ask(`/api/positions/client/${id}`);
    await pin(BYCLIENT, 1, "each client", {
      northwind: out,
      others,
      ...(await noTokenAnswers(`/api/positions/client/${CLIENT.northwind}`)),
    });
  });

  it("the filters and paging of the list, within one client; showAllSiblings and the subcategory row", async () => {
    const base = `/api/positions/client/${CLIENT.northwind}`;
    const cases: Array<[string, Record<string, string>]> = [
      ["search", { search: "forklift" }],
      ["title", { titleFilter: "ware" }],
      ["position code", { positionIdFilter: "NW00" }],
      ["location", { locationFilter: "toronto" }],
      ["a client filter is ignored here", { clientFilter: "no-such-client" }],
      ["every sibling shown", { showAllSiblings: "true" }],
      [
        "subcategory only",
        { isSubcategoryFilter: "true", showAllSiblings: "true" },
      ],
      ["start date", { dateFilter: "2026-09-15" }],
      ["page 2 of 2", { limit: "1", page: "2" }],
      ["past the end", { limit: "1", page: "9" }],
      ["page 0", { page: "0" }],
      ["limit not a number", { limit: "abc" }],
      ["a comma in the search text", { search: "a,b" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases) out[name] = await ask(`${base}?${qs(q)}`);
    await pin(BYCLIENT, 2, "filters and paging", out);
  });

  it("a row with no client name: the client's own list names it after its client, the all-positions list leaves it empty", async () => {
    const made = await makePosition("admin", "noname");
    await patch("positions", made.id, { client_name: null });
    const byClient = await ask(
      `/api/positions/client/${CLIENT.northwind}?search=${encodeURIComponent(made.title)}`
    );
    const all = await ask(
      `/api/positions?search=${encodeURIComponent(made.title)}`
    );
    const nameOf = (a: any) => a.answer.positions.map((p: any) => p.clientName);
    expect(nameOf(byClient)).toEqual(["Northwind Test Staffing Client"]);
    expect(nameOf(all)).toEqual([null]);
    await pin(BYCLIENT, 4, "a row with no client name", {
      "the client's list": nameOf(byClient),
      "the all-positions list": nameOf(all),
    });
    await sweepPositions();
  });

  it("a client nobody has is a 404, something that is not an id too", async () => {
    await pin(BYCLIENT, 3, "no such client", {
      "an id nobody has": await ask(`/api/positions/client/${NO_SUCH_ID}`),
      "not an id": await ask("/api/positions/client/not-an-id"),
      "a client with no position": await ask(
        `/api/positions/client/${CLIENT.prairie}?search=zzz`
      ),
    });
  });
});

describe("GET /api/positions/:id", () => {
  it("every staff account reads a position the same way; a jobseeker, no token and a bad token are refused", async () => {
    const warehouse = await matrix(
      `/api/positions/${POSITION.warehouse}`,
      STAFF_ROLES,
      { fixedClock: true }
    );
    expect(warehouse.refused.jobseeker.status).toBe(403);
    const others: Record<string, unknown> = {};
    for (const [name, id] of Object.entries(POSITION))
      others[name] = await ask(`/api/positions/${id}`);
    await pin(ONE, 1, "each seeded position", {
      warehouse,
      others,
      ...(await noTokenAnswers(`/api/positions/${POSITION.warehouse}`)),
    });
  });

  it("a position nobody has, and something that is not an id, are both a 404 (any error is a 404)", async () => {
    await pin(ONE, 2, "no such position", {
      "an id nobody has": await ask(`/api/positions/${NO_SUCH_ID}`),
      "not an id": await ask("/api/positions/not-an-id"),
      "an id in capitals": await ask(
        `/api/positions/${POSITION.warehouse.toUpperCase()}`
      ),
      "the word draft is the drafts list, not a position": await ask(
        "/api/positions/draft?limit=1"
      ),
    });
  });

  it("the read leaves the table as it was: the list and the single read agree on who is assigned", async () => {
    const list = await ask(`/api/positions?${qs({ search: "NW001" })}`);
    const one = await ask(`/api/positions/${POSITION.warehouse}`);
    expect(
      (list.answer.positions[0].assignedJobseekers as string[]).length
    ).toBe(3);
    expect((one.answer.assigned_jobseekers as string[]).length).toBe(3);
    expect(await positionCount()).toBe(6);
  });
});

describe("GET /api/positions/generate-code/:clientId", () => {
  it("every staff account gets the next code of a client (the highest number of positions and drafts, plus one); a jobseeker is refused", async () => {
    const out = await matrix(
      `/api/positions/generate-code/${CLIENT.northwind}`,
      STAFF_ROLES,
      { fixedClock: true }
    );
    expect(out.refused.jobseeker.status).toBe(403);
    const others: Record<string, unknown> = {};
    for (const [name, id] of Object.entries(CLIENT))
      others[name] = await ask(`/api/positions/generate-code/${id}`);
    await pin(CODE, 1, "each seeded client", {
      northwind: out,
      others,
      ...(await noTokenAnswers(
        `/api/positions/generate-code/${CLIENT.northwind}`
      )),
    });
  });

  it("a client nobody has is a 404; a client with no short code a 400; the code counts the codes of positions", async () => {
    const noCode = await makeClient("admin", "r8nocode", {
      shortCode: undefined,
    });
    const out: Record<string, unknown> = {
      "an id nobody has": await ask(
        `/api/positions/generate-code/${NO_SUCH_ID}`
      ),
      "not an id": await ask("/api/positions/generate-code/not-an-id"),
    };
    // the client made without a short code
    const r = await ask(`/api/positions/generate-code/${noCode.id}`);
    out["a client with no short code"] = r;
    expect(r.status).toBe(400);
    await pin(CODE, 2, "what is refused", out);
  });
});
