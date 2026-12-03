// API pins for what the consent lists do with the values they are given (R-7b step 2, inbox 106):
//   GET /api/consent/documents, /templates, /records/:documentId and /entity-records/:consentableId
//
// The text of a search box or a column filter is matched as text: `,` `(` `)` `"` `\` `%` `_` `*` and `.` mean nothing but
// themselves, and a text that looks like filter syntax cannot widen the match. The expected answer of each case is worked
// out here with plain JavaScript from the unfiltered list (never copied from a run): the rows whose columns contain the
// text, in any capitals. A date that is not a date is ignored; a page or size that is not a whole number of 1 or more is
// the default; a parameter sent twice counts as empty.
//
// The test makes rows of its own (documents "R7 ...", templates "R7 ...", records on them), removed in beforeAll and afterAll.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  call,
  CONSENT_PEOPLE,
  expectSeedUnchanged,
  FIELDS,
  insertDocument,
  insertRecord,
  rest,
  seedState,
  sweepConsent,
} from "./consent-helpers";
import { pin } from "./module-helpers";

const P = CONSENT_PEOPLE;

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
  "r7 ACME",
  "R7%",
  "R7_",
  "a%b",
  "Pat O'Neil, Jr.",
  "(Sr)",
  "50%",
  "x_y \\ z",
  "R7 zzz,id.not.is.null",
  "zzz,consented_name.not.is.null",
  "zzz),(id.not.is.null",
];

const DOC_ONE = `R7 Acme, Inc (West) "Q" 100% a_b \\ end.pdf`;
const DOC_TWO = "R7 acme inc other.pdf";
const NAME_ONE = `Pat O'Neil, Jr. (Sr) "P" 50% x_y \\ z`;

let seeded: Awaited<ReturnType<typeof seedState>>;
let docOne: string;
let docTwo: string;
beforeAll(async () => {
  await sweepConsent();
  seeded = await seedState();
  docOne = (await insertDocument({ file_name: DOC_ONE })).id;
  docTwo = (await insertDocument({ file_name: DOC_TWO })).id;
  await insertDocument({ file_name: "R7 zzz.pdf" });
  // three records on the first document: signed with a hard name, not signed, signed with a plain name
  await insertRecord(docOne, {
    consentable_id: P.sin,
    status: "completed",
    consented_name: NAME_ONE,
    completed_at: "2026-11-01T10:00:00Z",
  });
  await insertRecord(docOne, { consentable_id: P.cash });
  await insertRecord(docOne, {
    consentable_id: P.hybrid,
    status: "completed",
    consented_name: "plain name",
    completed_at: "2026-11-01T11:00:00Z",
  });
  // the same person on a second document, not signed
  await insertRecord(docTwo, { consentable_id: P.sin });
  for (const t of [
    {
      template_name: `R7 Waiver, Inc (West) "Q" 100% a_b \\`,
      template_description: `desc 50% x_y , ( ) "`,
      file_name: "R7 f,(x).pdf",
    },
    {
      template_name: "R7 plain",
      template_description: null,
      file_name: "r7.pdf",
    },
  ]) {
    const r = await rest("consent_document_templates", "POST", {
      ...t,
      file_path: "originals/autofill-agreement.pdf",
      field_mappings: FIELDS,
      created_by: "00000000-0000-4000-8000-000000000002",
    });
    expect(r.status, r.text).toBe(201);
  }
});
afterAll(async () => {
  await sweepConsent();
  await expectSeedUnchanged(seeded);
});

const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
const get = async (path: string, q: Record<string, string> = {}) => {
  const r = await call("admin", `${path}?${qs(q)}`);
  return r;
};
const contains = (value: unknown, text: string) =>
  typeof value === "string" && value.toLowerCase().includes(text.toLowerCase());
const sorted = (list: string[]) => [...list].sort();

describe("the document list", () => {
  it("the search box and the file name filter match the text typed, as text, and nothing else", async () => {
    const all = (await get("/api/consent/documents", { limit: "100" })).json
      .documents as any[];
    expect(all.length).toBeGreaterThanOrEqual(7);
    const seen: Record<string, unknown> = {};
    for (const text of TEXTS) {
      const search = await get("/api/consent/documents", {
        search: text,
        limit: "100",
      });
      expect(search.status, `search ${text}`).toBe(200);
      const wantSearch = all.filter((d) =>
        [d.fileName, d.filePath, d.uploader.email, d.uploader.name].some((v) =>
          contains(v, text.trim())
        )
      );
      expect(
        sorted(search.json.documents.map((d: any) => d.id)),
        `search ${text}`
      ).toEqual(sorted(wantSearch.map((d) => d.id)));
      const column = await get("/api/consent/documents", {
        fileNameFilter: text,
        limit: "100",
      });
      expect(column.status, `file name ${text}`).toBe(200);
      expect(
        sorted(column.json.documents.map((d: any) => d.id)),
        `file name ${text}`
      ).toEqual(
        sorted(
          all.filter((d) => contains(d.fileName, text.trim())).map((d) => d.id)
        )
      );
      seen[text] = {
        search: search.json.documents.map((d: any) => d.fileName),
        fileName: column.json.documents.map((d: any) => d.fileName),
      };
    }
    await pin("api-consent-search-values", 1, "documents, the texts", seen);
  });

  it("a date that is not a date is ignored, a page or size that is not a whole number of 1 or more is the default, a parameter sent twice counts as empty", async () => {
    const plain = await get("/api/consent/documents", { fileNameFilter: "R7" });
    expect(plain.status).toBe(200);
    for (const q of [
      { dateFilter: "not-a-date" },
      { dateFilter: "2026-13-45" },
      { page: "-1" },
      { page: "0" },
      { page: "abc" },
      { limit: "-1" },
      { limit: "0" },
      { limit: "abc" },
    ]) {
      const r = await get("/api/consent/documents", {
        fileNameFilter: "R7",
        ...q,
      });
      expect(r.status, JSON.stringify(q)).toBe(200);
      expect(r.json, JSON.stringify(q)).toEqual(plain.json);
    }
    const twice = await call(
      "admin",
      "/api/consent/documents?fileNameFilter=R7&search=a&search=b"
    );
    expect(twice.status).toBe(200);
    expect(twice.json).toEqual(plain.json);
  });
});

describe("the template list", () => {
  it("the search box matches the text typed, as text, in the name, the description and the file name", async () => {
    const unfiltered = await get("/api/consent/templates", {
      includeInactive: "true",
    });
    const all = unfiltered.json.templates as any[];
    expect(all.length).toBeGreaterThanOrEqual(4);
    const seen: Record<string, unknown> = {};
    for (const text of TEXTS) {
      const r = await get("/api/consent/templates", {
        search: text,
        includeInactive: "true",
      });
      expect(r.status, `search ${text}`).toBe(200);
      const want = all.filter((t) =>
        [t.templateName, t.templateDescription, t.fileName].some((v) =>
          contains(v, text.trim())
        )
      );
      expect(
        sorted(r.json.templates.map((t: any) => t.id)),
        `search ${text}`
      ).toEqual(sorted(want.map((t) => t.id)));
      seen[text] = r.json.templates.map((t: any) => t.templateName);
    }
    await pin("api-consent-search-values", 2, "templates, the texts", seen);
    const twice = await call(
      "admin",
      "/api/consent/templates?includeInactive=true&search=a&search=b"
    );
    expect(twice.status).toBe(200);
    expect(twice.json).toEqual(unfiltered.json);
  });
});

describe("the record list of one document", () => {
  it("the search box and the name filter match the text typed, as text, in the name signed", async () => {
    const path = `/api/consent/records/${docOne}`;
    const all = (await get(path, { limit: "100" })).json.records as any[];
    expect(all).toHaveLength(3);
    const seen: Record<string, unknown> = {};
    for (const text of TEXTS) {
      const want = sorted(
        all
          .filter((r) => contains(r.consentedName, text.trim()))
          .map((r) => r.id)
      );
      for (const key of ["search", "nameFilter"]) {
        const r = await get(path, { [key]: text, limit: "100" });
        expect(r.status, `${key} ${text}`).toBe(200);
        expect(
          sorted(r.json.records.map((x: any) => x.id)),
          `${key} ${text}`
        ).toEqual(want);
        seen[`${key}: ${text}`] = r.json.records.map(
          (x: any) => x.consentedName
        );
      }
    }
    await pin("api-consent-search-values", 3, "records, the texts", seen);
  });

  it("a date that is not a date is ignored, a page or size that is not a whole number of 1 or more is the default, a parameter sent twice counts as empty", async () => {
    const path = `/api/consent/records/${docOne}`;
    const plain = await get(path);
    expect(plain.status).toBe(200);
    for (const q of [
      { dateFilter: "not-a-date" },
      { dateFilter: "2026-13-45" },
      { page: "-1" },
      { page: "0" },
      { page: "abc" },
      { limit: "-1" },
      { limit: "0" },
      { limit: "abc" },
    ]) {
      const r = await get(path, q);
      expect(r.status, JSON.stringify(q)).toBe(200);
      expect(r.json, JSON.stringify(q)).toEqual(plain.json);
    }
    const twice = await call("admin", `${path}?search=a&search=b`);
    expect(twice.status).toBe(200);
    expect(twice.json).toEqual(plain.json);
  });
});

describe("the records of one person", () => {
  it("the search box matches the text typed, as text, in the file name of the document or the name signed", async () => {
    const path = `/api/consent/entity-records/${P.sin}`;
    const all = (await get(path, { limit: "100" })).json.records as any[];
    // the two made here, and the seed's own
    expect(all.length).toBeGreaterThanOrEqual(4);
    const seen: Record<string, unknown> = {};
    for (const text of TEXTS) {
      const r = await get(path, { search: text, limit: "100" });
      expect(r.status, `search ${text}`).toBe(200);
      const want = all.filter(
        (x) =>
          contains(x.consent_documents.file_name, text) ||
          contains(x.consented_name, text)
      );
      expect(
        sorted(r.json.records.map((x: any) => x.id)),
        `search ${text}`
      ).toEqual(sorted(want.map((x) => x.id)));
      seen[text] = r.json.records.map(
        (x: any) => `${x.consent_documents.file_name} | ${x.consented_name}`
      );
    }
    await pin("api-consent-search-values", 4, "one person, the texts", seen);
  });

  it("a page or size that is not a whole number of 1 or more is the default, a parameter sent twice counts as empty", async () => {
    const path = `/api/consent/entity-records/${P.sin}`;
    const plain = await get(path);
    expect(plain.status).toBe(200);
    for (const q of [
      { page: "-1" },
      { page: "0" },
      { page: "abc" },
      { limit: "-1" },
      { limit: "0" },
      { limit: "abc" },
    ]) {
      const r = await get(path, q);
      expect(r.status, JSON.stringify(q)).toBe(200);
      expect(r.json, JSON.stringify(q)).toEqual(plain.json);
    }
    const twice = await call("admin", `${path}?search=a&search=b`);
    expect(twice.status).toBe(200);
    expect(twice.json).toEqual(plain.json);
  });
});
