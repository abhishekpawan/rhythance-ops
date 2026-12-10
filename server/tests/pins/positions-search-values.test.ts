// API pins for what the three position lists do with the values they are given (R-8b step 2c, inbox 137):
//   GET /api/positions, GET /api/positions/client/:clientId and GET /api/positions/draft
//
// The text of a search box or a column filter is matched as text: `,` `(` `)` `"` `\` `%` `_` `*` and `.` mean nothing but
// themselves, and a text that looks like filter syntax cannot widen the match. The expected answer of each case is worked
// out here with plain JavaScript from the unfiltered list (never copied from a run): the rows whose columns contain the
// text, in any capitals. A date that is not a date is ignored; a page or size that is not a whole number of 1 or more is
// the default; a parameter sent twice counts as empty (the same rules as the clients and consent lists).
//
// The test makes rows of its own (positions and drafts "R8 ..."), removed in beforeAll and afterAll.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  call,
  CLIENT,
  makeDraft,
  makePosition,
  seededState,
  sweepPositions,
} from "./position-helpers";

/** The texts a person can type that a filter would read as syntax or as a pattern, and some that match real rows. */
const TEXTS = [
  ",",
  "(",
  ")",
  '"',
  "\\",
  "%",
  "_",
  "*",
  ".",
  "Acme, Inc",
  "(West)",
  '"Q"',
  "100%",
  "a_b",
  "\\ end",
  "r8 ACME",
  "R8%",
  "R8_",
  "a%b",
  "St. John's, (NL)",
  "50%",
  "R8 zzz,id.not.is.null",
  "zzz,title.not.is.null",
  "zzz),(id.not.is.null",
];

const HARD_TITLE = `R8 Acme, Inc (West) "Q" 100% a_b \\ end`;
const HARD_CITY = `St. John's, (NL) 50% x_y`;

let seeded: Awaited<ReturnType<typeof seededState>>;
beforeAll(async () => {
  await sweepPositions();
  seeded = await seededState();
  await makePosition("admin", "hard", {
    title: HARD_TITLE,
    positionNumber: "R8-N_1,(a)",
    city: HARD_CITY,
    province: "ON",
  });
  await makePosition("admin", "plain", {
    title: "R8 acme inc other",
    city: "Plainville",
  });
  await makePosition("admin", "q", {
    client: CLIENT.quebec,
    title: "R8 Quebec, (QC) %",
    city: "Montreal",
  });
  await makeDraft("admin", "hard", {
    title: HARD_TITLE,
    position_number: "R8-N_1,(a)",
  });
  await makeDraft("admin", "plain", { title: "R8 acme inc other" });
});
afterAll(async () => {
  await sweepPositions();
  expect(await seededState()).toEqual(seeded);
});

const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
const get = (path: string, q: Record<string, string> = {}) =>
  call("admin", `${path}?${qs(q)}`);
const contains = (value: unknown, text: string) =>
  typeof value === "string" && value.toLowerCase().includes(text.toLowerCase());
const ids = (rows: any[]) => rows.map((r) => r.id).sort();

const POSITION_SEARCH = [
  "positionCode",
  "positionNumber",
  "title",
  "city",
  "province",
  "employmentTerm",
  "employmentType",
  "positionCategory",
  "experience",
  "clientName",
];

describe.each([
  ["the positions list", "/api/positions"],
  ["a client's positions", `/api/positions/client/${CLIENT.northwind}`],
])("%s", (_name, path) => {
  it("the search box and the column filters match the text typed, as text, and nothing else", async () => {
    const all = (await get(path, { limit: "100" })).json.positions as any[];
    expect(all.length).toBeGreaterThanOrEqual(3);
    // the hard texts do match the rows made for them: the cases below are not all empty
    for (const text of ["Acme, Inc", "100%", "(West)"])
      expect(
        (await get(path, { titleFilter: text })).json.positions.length,
        text
      ).toBeGreaterThanOrEqual(1);
    for (const text of TEXTS) {
      const t = text.trim();
      const cases: Array<[string, Record<string, string>, string[]]> = [
        ["search", { search: text }, POSITION_SEARCH],
        ["title", { titleFilter: text }, ["title"]],
        ["position id", { positionIdFilter: text }, ["positionCode"]],
        ["position number", { positionNumberFilter: text }, ["positionNumber"]],
        ["location", { locationFilter: text }, ["city", "province"]],
      ];
      for (const [name, query, columns] of cases) {
        const r = await get(path, { ...query, limit: "100" });
        expect(r.status, `${name} ${text}`).toBe(200);
        const want = all.filter((p) => columns.some((c) => contains(p[c], t)));
        expect(ids(r.json.positions), `${name} ${text}`).toEqual(ids(want));
        expect(r.json.pagination.totalFiltered, `${name} ${text}`).toBe(
          want.length
        );
      }
    }
  });

  it("a date that is not a date is ignored; a text sent twice counts as empty", async () => {
    const all = (await get(path, { limit: "100" })).json;
    for (const query of [
      { dateFilter: "not-a-date" },
      { dateFilter: "2026-13-45" },
    ]) {
      const r = await get(path, { ...query, limit: "100" });
      expect(r.status, JSON.stringify(query)).toBe(200);
      expect(ids(r.json.positions)).toEqual(ids(all.positions));
    }
    for (const q of [
      "search=Loader&search=Driver",
      "titleFilter=a&titleFilter=b",
      "locationFilter=x&locationFilter=y",
      "dateFilter=2026-09-15&dateFilter=2026-09-16",
      "employmentTermFilter=Temporary&employmentTermFilter=Permanent",
    ]) {
      const r = await call("admin", `${path}?${q}&limit=100`);
      expect(r.status, q).toBe(200);
      expect(ids(r.json.positions), q).toEqual(ids(all.positions));
    }
  });

  it("a page or a size that is not a whole number of 1 or more is the default", async () => {
    const first = (await get(path, {})).json;
    expect(first.pagination).toMatchObject({ page: 1, limit: 10 });
    for (const q of [
      { page: "0" },
      { page: "-1" },
      { page: "abc" },
      { page: "" },
      { limit: "0" },
      { limit: "-3" },
      { limit: "abc" },
      { limit: "" },
    ]) {
      const r = await get(path, q);
      expect(r.status, JSON.stringify(q)).toBe(200);
      expect(r.json.pagination, JSON.stringify(q)).toEqual(first.pagination);
      expect(ids(r.json.positions), JSON.stringify(q)).toEqual(
        ids(first.positions)
      );
    }
    const twice = await call("admin", `${path}?page=2&page=3&limit=1&limit=2`);
    expect(twice.status).toBe(200);
    expect(twice.json.pagination).toMatchObject({ page: 1, limit: 10 });
  });
});

describe("the position clientFilter on the positions list", () => {
  it("matches the client's name as text", async () => {
    const all = (await get("/api/positions", { limit: "100" })).json
      .positions as any[];
    for (const text of TEXTS) {
      const r = await get("/api/positions", {
        clientFilter: text,
        limit: "100",
      });
      expect(r.status, text).toBe(200);
      const want = all.filter((p) => contains(p.clientName, text.trim()));
      expect(ids(r.json.positions), text).toEqual(ids(want));
    }
  });
});

describe("the drafts list", () => {
  it("the search box and the column filters match the text typed, as text, and nothing else", async () => {
    const all = (await get("/api/positions/draft", { limit: "100" })).json
      .drafts as any[];
    expect(all.length).toBeGreaterThanOrEqual(5);
    for (const text of ["Acme, Inc", "100%", "(West)"])
      expect(
        (await get("/api/positions/draft", { titleFilter: text })).json.drafts
          .length,
        text
      ).toBeGreaterThanOrEqual(1);
    for (const text of TEXTS) {
      const t = text.trim();
      const cases: Array<[string, Record<string, string>, string[]]> = [
        [
          "search",
          { search: text },
          ["title", "positionCode", "positionNumber", "clientName"],
        ],
        ["title", { titleFilter: text }, ["title"]],
        ["client", { clientFilter: text }, ["clientName"]],
        ["position id", { positionIdFilter: text }, ["positionCode"]],
        ["position code", { positionCodeFilter: text }, ["positionNumber"]],
      ];
      for (const [name, query, columns] of cases) {
        const r = await get("/api/positions/draft", { ...query, limit: "100" });
        expect(r.status, `${name} ${text}`).toBe(200);
        const want = all.filter((d) => columns.some((c) => contains(d[c], t)));
        expect(ids(r.json.drafts), `${name} ${text}`).toEqual(ids(want));
        expect(r.json.pagination.totalFiltered, `${name} ${text}`).toBe(
          want.length
        );
      }
    }
  });

  it("a date that is not a date is ignored; a text sent twice counts as empty", async () => {
    const all = (await get("/api/positions/draft", { limit: "100" })).json;
    for (const key of ["dateFilter", "createdDateFilter", "startDateFilter"]) {
      for (const value of ["not-a-date", "2026-13-45"]) {
        const r = await get("/api/positions/draft", {
          [key]: value,
          limit: "100",
        });
        expect(r.status, `${key} ${value}`).toBe(200);
        expect(ids(r.json.drafts), `${key} ${value}`).toEqual(ids(all.drafts));
      }
    }
    for (const q of [
      "search=cashier&search=forklift",
      "titleFilter=a&titleFilter=b",
      "creatorFilter=a&creatorFilter=b",
      "dateFilter=2026-11-12&dateFilter=2026-11-13",
    ]) {
      const r = await call("admin", `/api/positions/draft?${q}&limit=100`);
      expect(r.status, q).toBe(200);
      expect(ids(r.json.drafts), q).toEqual(ids(all.drafts));
    }
  });

  it("a page or a size that is not a whole number of 1 or more is the default", async () => {
    const first = (await get("/api/positions/draft", {})).json;
    expect(first.pagination).toMatchObject({ page: 1, limit: 10 });
    for (const q of [
      { page: "0" },
      { page: "-1" },
      { page: "abc" },
      { page: "" },
      { limit: "0" },
      { limit: "-2" },
      { limit: "abc" },
      { limit: "" },
    ]) {
      const r = await get("/api/positions/draft", q);
      expect(r.status, JSON.stringify(q)).toBe(200);
      expect(r.json.pagination, JSON.stringify(q)).toEqual(first.pagination);
      expect(ids(r.json.drafts), JSON.stringify(q)).toEqual(ids(first.drafts));
    }
  });
});
