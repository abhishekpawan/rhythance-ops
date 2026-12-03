// API pins for the two consent reads of the staff screens (R-7, recorded on the code as it is, before the split):
//   GET /api/consent/documents              the list of documents (the dashboard): filters, paging, who uploaded each one,
//                                           how many people signed
//   GET /api/consent/records/:documentId    one document and its records (the detail page): filters, paging, who each
//                                           record is for
//
// Both are `authorizeRoles(["admin", "recruiter"])`: all eight staff accounts get the same answer, a jobseeker a 403.
// The list leaves out the jobseeker onboarding document. Writes: none (the rows are the seed's), except the few pins that
// make a document of their own, named "R7 ...", removed in beforeAll and afterAll.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { matrix, noTokenAnswers, pin, STAFF_ROLES } from "./module-helpers";
import {
  answered,
  CONSENT,
  expectSeedUnchanged,
  insertDocument,
  insertRecord,
  NO_SUCH_ID,
  seedState,
  sweepConsent,
  call,
  CONSENT_PEOPLE,
} from "./consent-helpers";

const LIST = "api-consent-documents";
const RECORDS = "api-consent-records";

let seeded: Awaited<ReturnType<typeof seedState>>;
beforeAll(async () => {
  await sweepConsent();
  seeded = await seedState();
});
afterAll(async () => {
  await sweepConsent();
  await expectSeedUnchanged(seeded);
});

const ask = async (path: string, who: "admin" | "recruiter" = "admin") =>
  answered(await call(who, path));
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
const D = CONSENT.documents;

describe("GET /api/consent/documents", () => {
  it("every staff account gets the same list, the newest document first, with who made each and how many signed; a jobseeker, no token and a bad token are refused", async () => {
    const out = await matrix("/api/consent/documents", STAFF_ROLES);
    expect(out.refused.jobseeker.status).toBe(403);
    await pin(LIST, 1, "the default list for every role", {
      ...out,
      ...(await noTokenAnswers("/api/consent/documents")),
    });
  });

  it("the search box looks in file name, file path and the uploader's e-mail or name; text that is part of the filter syntax", async () => {
    const cases: Array<[string, string]> = [
      ["file name", "client-terms"],
      ["file path", "autofill"],
      ["the uploader's e-mail", "superadmin@example"],
      ["the uploader's name", "test recruiter"],
      ["spaces around the text", "  retired  "],
      ["only spaces", "   "],
      ["nothing matches", "no-such-document"],
      ["a comma", "client, terms"],
      ["a comma and a filter written into the text", "zzz,id.not.is.null"],
      ["a percent sign", "%"],
      ["an underscore", "_"],
      ["a bracket", "terms ("],
      ["a quote", 'terms "'],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, term] of cases)
      out[name] = await ask(`/api/consent/documents?${qs({ search: term })}`);
    await pin(LIST, 2, "the search box", out);
  });

  it("each column filter, and two of them together; the uploader filter is sent by the screen and the server ignores it", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["file name", { fileNameFilter: "agree" }],
      ["file name, capitals", { fileNameFilter: "CLIENT" }],
      ["status: active", { statusFilter: "active" }],
      ["status: inactive", { statusFilter: "inactive" }],
      ["status: Active in capitals", { statusFilter: "Active" }],
      [
        "status: any other word counts as inactive",
        { statusFilter: "whatever" },
      ],
      ["recipient type: client", { recipientTypeFilter: "client" }],
      [
        "recipient type: jobseeker",
        { recipientTypeFilter: "jobseeker_profile" },
      ],
      ["recipient type: nothing matches", { recipientTypeFilter: "user" }],
      ["a day: 5 October 2026", { dateFilter: "2026-10-05" }],
      ["a day nobody made a document", { dateFilter: "2026-01-01" }],
      ["a day with a time", { dateFilter: "2026-10-05T23:30:00-05:00" }],
      ["a date that is not a date", { dateFilter: "not-a-date" }],
      ["uploader (ignored)", { uploaderFilter: "nobody-at-all" }],
      [
        "active and a file name",
        { statusFilter: "active", fileNameFilter: "test" },
      ],
      [
        "a file name and a recipient type",
        { fileNameFilter: "pdf", recipientTypeFilter: "jobseeker_profile" },
      ],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(`/api/consent/documents?${qs(q)}`);
    await pin(LIST, 3, "the column filters", out);
  });

  it("paging: pages of one and two, past the last page, the values the server does not guard, and a recipient type filter after paging (inbox 43)", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["page 1 of 2", { page: "1", limit: "2" }],
      ["page 2 of 2", { page: "2", limit: "2" }],
      ["page 3, past the end", { page: "3", limit: "2" }],
      ["limit 1", { limit: "1" }],
      ["a limit larger than the table", { limit: "500" }],
      ["page 0", { page: "0", limit: "2" }],
      ["a negative page", { page: "-1", limit: "2" }],
      ["limit 0", { limit: "0" }],
      ["a negative limit", { limit: "-1" }],
      ["limit not a number", { limit: "abc" }],
      ["page not a number", { page: "abc" }],
      ["a decimal limit", { limit: "2.9" }],
      ["a filter and paging", { fileNameFilter: "pdf", limit: "2", page: "2" }],
      [
        "inbox 43: recipient type client on page 1 of 1-document pages",
        { recipientTypeFilter: "client", limit: "1", page: "1" },
      ],
      [
        "inbox 43: recipient type client on page 2 of 1-document pages",
        { recipientTypeFilter: "client", limit: "1", page: "2" },
      ],
      [
        "inbox 43: recipient type jobseeker, pages of 2",
        { recipientTypeFilter: "jobseeker_profile", limit: "2", page: "1" },
      ],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(`/api/consent/documents?${qs(q)}`);
    await pin(LIST, 4, "paging", out);
  });

  it("the shared onboarding document is not listed, and a document with no record shows no recipients", async () => {
    await sweepConsent();
    const onboarding = await insertDocument({
      file_name: "R7 onboarding.pdf",
      is_jobseeker_onboarding: true,
    });
    const empty = await insertDocument({ file_name: "R7 no records.pdf" });
    const r = await call("admin", "/api/consent/documents?search=R7");
    expect(r.status).toBe(200);
    expect(r.json.documents.map((d: any) => d.id)).toEqual([empty.id]);
    expect(r.json.documents[0].recipientType).toBeNull();
    expect(r.json.documents[0].totalRecipients).toBe(0);
    // no count includes the onboarding document either (R-7b step 2): 4 seeded documents and "R7 no records"
    const all = await call("admin", "/api/consent/documents?limit=500");
    expect(all.json.documents.some((d: any) => d.id === onboarding.id)).toBe(
      false
    );
    expect(r.json.pagination.total).toBe(5);
    expect(r.json.pagination.totalFiltered).toBe(1);
    expect(all.json.documents).toHaveLength(5);
    expect(all.json.pagination.total).toBe(5);
    expect(all.json.pagination.totalFiltered).toBe(5);
    await pin(LIST, 5, "no count includes the onboarding document", {
      searchR7: answered({
        ...r,
        json: {
          ...r.json,
          documents: r.json.documents.map((d: any) => ({
            ...d,
            id: "<id>",
          })),
        },
      }),
      listedWithOnboarding: all.json.documents.length,
      pagination: all.json.pagination,
    });
  });
});

describe("GET /api/consent/records/:documentId", () => {
  const records = (id: string, q: Record<string, string> = {}) =>
    `/api/consent/records/${id}?${qs(q)}`;

  it("every staff account gets the same document and records, the newest first, each with who it is for; a jobseeker, no token and a bad token are refused", async () => {
    const out = await matrix(records(D.testConsent), STAFF_ROLES);
    expect(out.refused.jobseeker.status).toBe(403);
    await pin(RECORDS, 1, "one document for every role", {
      ...out,
      ...(await noTokenAnswers(records(D.testConsent))),
    });
  });

  it("each seeded document: standard for jobseekers, standard for a client, auto-fill with its template, inactive", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, id] of Object.entries(D))
      out[name] = await ask(records(id));
    await pin(RECORDS, 2, "the four seeded documents", out);
  });

  it("the search box, the filters, the date and paging on the auto-fill document", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["search: the name signed", { search: "Etransfer" }],
      ["search: capitals", { search: "ELY" }],
      ["search: a comma", { search: "Ely, E" }],
      [
        "search: a comma and a filter written into the text",
        { search: "zzz,id.not.is.null" },
      ],
      ["search: a percent sign", { search: "%" }],
      ["search: nothing", { search: "nobody" }],
      ["status: pending", { statusFilter: "pending" }],
      ["status: completed", { statusFilter: "completed" }],
      ["status: expired", { statusFilter: "expired" }],
      ["status: a word nobody has", { statusFilter: "sent" }],
      ["status: in capitals", { statusFilter: "Pending" }],
      ["type: jobseeker", { typeFilter: "jobseeker_profile" }],
      ["type: client", { typeFilter: "client" }],
      ["name: part of the name signed", { nameFilter: "ely" }],
      ["name: the name of a record nobody signed", { nameFilter: "hana" }],
      ["a day: 11 October 2026 (sent)", { dateFilter: "2026-10-11" }],
      ["a day nobody sent", { dateFilter: "2026-01-01" }],
      ["a date that is not a date", { dateFilter: "not-a-date" }],
      ["page 1 of 2", { page: "1", limit: "2" }],
      ["page 2 of 2", { page: "2", limit: "2" }],
      ["page 3, past the end", { page: "3", limit: "2" }],
      ["limit 0", { limit: "0" }],
      ["a negative page", { page: "-1" }],
      ["limit not a number", { limit: "abc" }],
      ["a decimal limit", { limit: "2.9" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(records(D.autofill, q));
    await pin(RECORDS, 3, "filters and paging", out);
  });

  it("a document nobody has is a 404, and so is something that is not an id; a document with no record answers an empty list", async () => {
    await sweepConsent();
    const empty = await insertDocument({ file_name: "R7 empty.pdf" });
    const out: Record<string, unknown> = {};
    for (const [name, id] of [
      ["an id nobody has", NO_SUCH_ID],
      ["not an id", "not-an-id"],
    ] as const)
      out[name] = await ask(records(id));
    const r = await call("admin", records(empty.id));
    expect(r.status).toBe(200);
    out["a document with no record"] = answered({
      ...r,
      json: { ...r.json, document: { ...r.json.document, id: "<id>" } },
    });
    await pin(RECORDS, 4, "what is refused and the empty document", out);
  });

  it("a record whose person is gone is shown as Unknown with no e-mail; a record of the retired document is listed as it is", async () => {
    await sweepConsent();
    const doc = await insertDocument({ file_name: "R7 gone.pdf" });
    await insertRecord(doc.id, {
      consentable_id: NO_SUCH_ID,
      consentable_type: "jobseeker_profile",
      consent_token: "r7-gone-profile",
    });
    await insertRecord(doc.id, {
      consentable_id: CONSENT_PEOPLE.pacific,
      consentable_type: "client",
      consent_token: "r7-pacific-client",
    });
    await insertRecord(doc.id, {
      consentable_id: "00000000-0000-4000-8000-000000000011",
      consentable_type: "user",
      consent_token: "r7-user",
    });
    const r = await call("admin", records(doc.id));
    expect(r.status).toBe(200);
    await pin(RECORDS, 5, "the person behind each record", {
      records: answered({
        ...r,
        json: {
          ...r.json,
          document: { ...r.json.document, id: "<id>" },
          records: r.json.records
            .map((x: any) => ({
              ...x,
              id: "<id>",
              documentId: "<id>",
              consentToken: "<token>",
            }))
            .sort((a: any, b: any) =>
              a.consentableType < b.consentableType ? -1 : 1
            ),
        },
      }),
    });
  });
});
