// API pins for the small 500s of the clients lists (R-6b step 3, inbox 97 a, b, d):
//   (a) the text of the search box and of the column filters is matched as text: a comma, a bracket, a quote, a
//       backslash, a wildcard or filter words in it never change what is asked. One client and one draft per character
//       (named "R6 Txt <character> End"); each is found by its own name, from the search box and from the company name
//       filter, and by nothing else. Text made to look like filter syntax finds nothing.
//   (b) a page or size that is not a whole number of 1 or more is the default; a draft-list date that is not a date is
//       ignored.
//   (d) a short code that is not text is a 400 (it was a 500).
// Until R-6b most of these were a 500 (a comma, a bracket, a quote, a backslash) or silently wrong (a wildcard matched
// every row, a filter written into the text widened the match): the snapshots record the answers after the change; the
// answers before it are in the report of R-6b.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pin } from "./module-helpers";
import {
  answerOfRun,
  call,
  clientBody,
  clientCount,
  draftCount,
  makeClient,
  makeDraft,
  sweepClients,
} from "./client-helpers";

const TEXT = "api-clients-text";
const PAGING = "api-clients-paging";
const SHORT = "api-clients-short-code";

/** Every character a person may type that a filter, a pattern or the address could read as something. */
const CHARS = [
  ",",
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  '"',
  "'",
  "\\",
  "%",
  "_",
  "*",
  ".",
  ":",
  ";",
  "&",
  "#",
  "+",
  "|",
  "^",
  "$",
  "?",
  "~",
  "!",
  "=",
  "<",
  ">",
  "/",
  "-",
];
const nameOf = (c: string) => `R6 Txt ${c} End`;
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();

const ask = (path: string) => call("admin", path, { fixedClock: true });
/** The company names a list answered, and its status. */
const namesIn = (r: Awaited<ReturnType<typeof ask>>, key: string) => ({
  status: r.status,
  names: ((r.json?.[key] as any[]) ?? [])
    .map((x) => x.companyName as string)
    .filter((n) => n.startsWith("R6 Txt"))
    .sort(),
});

beforeAll(async () => {
  await sweepClients();
  for (const c of CHARS) {
    await makeClient("admin", "txt", { companyName: nameOf(c) });
    await makeDraft("admin", "txt", { companyName: nameOf(c) });
  }
});
afterAll(() => sweepClients());

describe("the text of a search box and of a column filter is matched as text", () => {
  it("the clients list: every character finds its own client, from the search box and from the company name filter", async () => {
    const out: Record<string, unknown> = {};
    for (const c of CHARS) {
      const text = `Txt ${c} End`;
      const search = namesIn(
        await ask(`/api/clients?${qs({ searchTerm: text, limit: "100" })}`),
        "clients"
      );
      const column = namesIn(
        await ask(
          `/api/clients?${qs({ companyNameFilter: text, limit: "100" })}`
        ),
        "clients"
      );
      out[c] = { search, column };
    }
    await pin(TEXT, 1, "the clients list, one client per character", out);
    for (const c of CHARS) {
      const o = out[c] as Record<string, { status: number; names: string[] }>;
      expect(o.search, `search ${c}`).toEqual({
        status: 200,
        names: [nameOf(c)],
      });
      expect(o.column, `column ${c}`).toEqual({
        status: 200,
        names: [nameOf(c)],
      });
    }
  });

  it("the drafts list: the same, from the search box and from the company name filter", async () => {
    const out: Record<string, unknown> = {};
    for (const c of CHARS) {
      const text = `Txt ${c} End`;
      const search = namesIn(
        await ask(`/api/clients/drafts?${qs({ search: text, limit: "100" })}`),
        "drafts"
      );
      const column = namesIn(
        await ask(
          `/api/clients/drafts?${qs({ companyNameFilter: text, limit: "100" })}`
        ),
        "drafts"
      );
      out[c] = { search, column };
    }
    await pin(TEXT, 2, "the drafts list, one draft per character", out);
    for (const c of CHARS) {
      const o = out[c] as Record<string, { status: number; names: string[] }>;
      expect(o.search, `search ${c}`).toEqual({
        status: 200,
        names: [nameOf(c)],
      });
      expect(o.column, `column ${c}`).toEqual({
        status: 200,
        names: [nameOf(c)],
      });
    }
  });

  it("text made to look like a filter finds nothing, and widens nothing: in the search box and in every column filter of both lists", async () => {
    const crafted = [
      "zzz,short_code.not.is.null,short_code.ilike.zzz",
      "zzz),(short_code.not.is.null",
      'zzz","company_name.not.is.null,x.eq."',
      "**",
      "%%",
      "__",
      ".*",
      "R6 Txt",
    ];
    const out: Record<string, unknown> = {};
    for (const text of crafted) {
      const entry: Record<string, unknown> = {};
      for (const key of [
        "searchTerm",
        "companyNameFilter",
        "shortCodeFilter",
        "listNameFilter",
        "contactFilter",
        "emailFilter",
        "mobileFilter",
        "paymentMethodFilter",
        "paymentCycleFilter",
      ]) {
        const r = await ask(
          `/api/clients?${qs({ [key]: text, limit: "100" })}`
        );
        entry[key] = { status: r.status, rows: r.json?.clients?.length };
      }
      for (const key of [
        "search",
        "companyNameFilter",
        "shortCodeFilter",
        "listNameFilter",
        "contactPersonFilter",
      ]) {
        const r = await ask(
          `/api/clients/drafts?${qs({ [key]: text, limit: "100" })}`
        );
        entry[`drafts ${key}`] = {
          status: r.status,
          rows: r.json?.drafts?.length,
        };
      }
      out[text] = entry;
    }
    await pin(TEXT, 3, "text that looks like a filter, in every box", out);
    for (const [text, entry] of Object.entries(out)) {
      // only "R6 Txt" finds anything: the names of this file's own rows (30), on the company name boxes and the search
      const allowed =
        text === "R6 Txt"
          ? [
              "searchTerm",
              "companyNameFilter",
              "search",
              "drafts search",
              "drafts companyNameFilter",
            ]
          : [];
      for (const [box, answer] of Object.entries(
        entry as Record<string, { status: number; rows: number }>
      )) {
        expect(answer.status, `${text} / ${box}`).toBe(200);
        if (!allowed.includes(box))
          expect(answer.rows, `${text} / ${box}`).toBe(0);
      }
    }
  });

  it("a text parameter sent twice, or as a list, counts as nothing typed", async () => {
    const out = {
      "list, searchTerm twice": namesIn(
        await ask("/api/clients?searchTerm=a&searchTerm=b&limit=100"),
        "clients"
      ),
      "list, a column filter twice": namesIn(
        await ask(
          "/api/clients?companyNameFilter=a&companyNameFilter=b&limit=100"
        ),
        "clients"
      ),
      "drafts, search twice": namesIn(
        await ask("/api/clients/drafts?search=a&search=b&limit=100"),
        "drafts"
      ),
      "drafts, a column filter as a list": namesIn(
        await ask("/api/clients/drafts?companyNameFilter[]=a&limit=100"),
        "drafts"
      ),
    };
    await pin(TEXT, 4, "a text parameter that is not one text", out);
    for (const [k, v] of Object.entries(out)) expect(v.status, k).toBe(200);
  });
});

describe("a page or a size that is not a whole number of 1 or more is the default", () => {
  const cases: Array<[string, Record<string, string>]> = [
    ["page 0", { page: "0", limit: "2" }],
    ["a negative page", { page: "-1", limit: "2" }],
    ["page not a number", { page: "abc", limit: "2" }],
    ["page empty", { page: "", limit: "2" }],
    ["a decimal page", { page: "2.9", limit: "2" }],
    ["limit 0", { limit: "0" }],
    ["a negative limit", { limit: "-5" }],
    ["limit not a number", { limit: "abc" }],
    ["limit empty", { limit: "" }],
    ["a decimal limit", { limit: "2.9" }],
    ["both wrong", { page: "x", limit: "y" }],
  ];
  const shape = (r: Awaited<ReturnType<typeof ask>>, key: string) => ({
    status: r.status,
    rows: (r.json?.[key] as any[] | undefined)?.length,
    pagination: r.json?.pagination
      ? {
          page: r.json.pagination.page,
          limit: r.json.pagination.limit,
          totalPages: r.json.pagination.totalPages,
          hasNextPage: r.json.pagination.hasNextPage,
          hasPrevPage: r.json.pagination.hasPrevPage,
        }
      : null,
  });

  it("the clients list", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = shape(await ask(`/api/clients?${qs(q)}`), "clients");
    out["page twice"] = shape(
      await ask("/api/clients?page=1&page=2&limit=2"),
      "clients"
    );
    await pin(PAGING, 1, "the clients list", out);
    for (const [k, v] of Object.entries(out))
      expect((v as { status: number }).status, k).toBe(200);
  });

  it("the drafts list, and a date that is not a date", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = shape(await ask(`/api/clients/drafts?${qs(q)}`), "drafts");
    const dates: Array<[string, Record<string, string>]> = [
      ["updated date not a date", { dateFilter: "abc" }],
      ["created date not a date", { createdDateFilter: "abc" }],
      ["an impossible date", { dateFilter: "2026-13-45" }],
      ["a date long ago", { dateFilter: "2001-01-01" }],
      ["a created date long ago", { createdDateFilter: "2001-01-01" }],
    ];
    for (const [name, q] of dates)
      out[name] = shape(
        await ask(`/api/clients/drafts?${qs({ ...q, limit: "100" })}`),
        "drafts"
      );
    await pin(PAGING, 2, "the drafts list, and its dates", out);
    for (const [k, v] of Object.entries(out))
      expect((v as { status: number }).status, k).toBe(200);
  });
});

describe("a short code that is not text is a 400, not a 500", () => {
  const values: Array<[string, unknown]> = [
    ["a number", 12345],
    ["zero", 0],
    ["true", true],
    ["false", false],
    ["a list", ["ab"]],
    ["an object", { a: 1 }],
  ];

  it("creating a client", async () => {
    const before = await clientCount();
    const out: Record<string, unknown> = {};
    for (const [name, value] of values)
      out[name] = answerOfRun(
        await call("admin", "/api/clients", {
          method: "POST",
          body: clientBody(`R6 Short ${name}`, { shortCode: value }),
        })
      );
    expect(await clientCount()).toBe(before);
    await pin(
      SHORT,
      1,
      "creating a client with a short code that is not text",
      out
    );
    for (const [k, v] of Object.entries(out))
      expect((v as { status: number }).status, k).toBe(400);
  });

  it("changing a client", async () => {
    const made = await makeClient("admin", "short", { shortCode: "SC" });
    const out: Record<string, unknown> = {};
    for (const [name, value] of values)
      out[name] = answerOfRun(
        await call("admin", `/api/clients/${made.id}`, {
          method: "PUT",
          body: clientBody(made.companyName, { shortCode: value }),
        })
      );
    await pin(
      SHORT,
      2,
      "changing a client to a short code that is not text",
      out
    );
    for (const [k, v] of Object.entries(out))
      expect((v as { status: number }).status, k).toBe(400);
    const stored = await call("admin", `/api/clients/${made.id}`);
    expect(stored.json?.shortCode).toBe("SC");
  });

  it("a draft takes it as it always did (pinned as it is)", async () => {
    const before = await draftCount();
    const out: Record<string, unknown> = {};
    for (const [name, value] of values)
      out[name] = answerOfRun(
        await call("admin", "/api/clients/draft", {
          method: "POST",
          body: { companyName: `R6 Short draft ${name}`, shortCode: value },
        })
      );
    await pin(
      SHORT,
      3,
      "making a draft with a short code that is not text",
      out
    );
    expect(await draftCount()).toBeGreaterThanOrEqual(before);
  });
});
