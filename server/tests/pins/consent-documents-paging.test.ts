// API pin for the paging of the consent documents list (R-7b step 1, inbox 105 and 43):
//   GET /api/consent/documents answers the page, and `totalFiltered`, `totalPages` and `hasNextPage` from the number of
//   documents the filters match, with the recipient type filter applied before the page is cut.
//
// The test makes 16 documents of its own (named "R7 paging NN", old enough to be listed after the seeded ones, so a file
// name filter on "R7 paging" leaves exactly these 16): the 10 newest are for jobseekers, the next 5 for clients, the
// oldest has no record. Writes: only those rows, removed in beforeAll and afterAll.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pin } from "./module-helpers";
import {
  answered,
  call,
  expectSeedUnchanged,
  insertDocument,
  insertRecord,
  CONSENT_PEOPLE,
  seedState,
  sweepConsent,
} from "./consent-helpers";

const LIST = "api-consent-documents-paging";

let seeded: Awaited<ReturnType<typeof seedState>>;
beforeAll(async () => {
  await sweepConsent();
  seeded = await seedState();
  // index 0 is the newest: 1 September 2026 .. 16 days earlier by the hour
  for (let i = 0; i < 16; i++) {
    const doc = await insertDocument({
      file_name: `R7 paging ${String(i + 1).padStart(2, "0")}.pdf`,
      created_at: new Date(Date.UTC(2026, 8, 1, 12 - i)).toISOString(),
    });
    if (i < 10)
      await insertRecord(doc.id, {
        consentable_type: "jobseeker_profile",
        consentable_id: CONSENT_PEOPLE.sin,
      });
    else if (i < 15)
      await insertRecord(doc.id, {
        consentable_type: "client",
        consentable_id: CONSENT_PEOPLE.northwind,
      });
  }
});
afterAll(async () => {
  await sweepConsent();
  await expectSeedUnchanged(seeded);
});

const qs = (q: Record<string, string>) =>
  new URLSearchParams({ fileNameFilter: "R7 paging", ...q }).toString();
const ask = async (q: Record<string, string>) =>
  call("admin", `/api/consent/documents?${qs(q)}`);
const names = (r: { json: any }) =>
  r.json.documents.map((d: any) => d.fileName);
const paging = (r: { json: any }) => {
  const { total: _total, ...rest } = r.json.pagination;
  return rest;
};

describe("GET /api/consent/documents paging", () => {
  it("16 documents at 10 a page: the counts are the filtered count, page 2 can be reached and holds the other 6", async () => {
    const one = await ask({ page: "1", limit: "10" });
    const two = await ask({ page: "2", limit: "10" });
    expect(names(one)).toHaveLength(10);
    expect(paging(one)).toEqual({
      page: 1,
      limit: 10,
      totalFiltered: 16,
      totalPages: 2,
      hasNextPage: true,
      hasPrevPage: false,
    });
    expect(names(two)).toEqual([
      "R7 paging 11.pdf",
      "R7 paging 12.pdf",
      "R7 paging 13.pdf",
      "R7 paging 14.pdf",
      "R7 paging 15.pdf",
      "R7 paging 16.pdf",
    ]);
    expect(paging(two)).toEqual({
      page: 2,
      limit: 10,
      totalFiltered: 16,
      totalPages: 2,
      hasNextPage: false,
      hasPrevPage: true,
    });
    await pin(LIST, 1, "sixteen documents at ten a page", {
      page1: { names: names(one), pagination: paging(one) },
      page2: { names: names(two), pagination: paging(two) },
    });
  });

  it("the recipient type filter counts the documents it matches wherever they are: clients sit on page 2 of the unfiltered list, jobseekers fill page 1", async () => {
    const clients = await ask({
      recipientTypeFilter: "client",
      page: "1",
      limit: "10",
    });
    expect(names(clients)).toEqual([
      "R7 paging 11.pdf",
      "R7 paging 12.pdf",
      "R7 paging 13.pdf",
      "R7 paging 14.pdf",
      "R7 paging 15.pdf",
    ]);
    expect(paging(clients)).toMatchObject({
      totalFiltered: 5,
      totalPages: 1,
      hasNextPage: false,
    });
    const jobseekersOne = await ask({
      recipientTypeFilter: "jobseeker_profile",
      page: "1",
      limit: "4",
    });
    const jobseekersThree = await ask({
      recipientTypeFilter: "jobseeker_profile",
      page: "3",
      limit: "4",
    });
    expect(names(jobseekersOne)).toHaveLength(4);
    expect(paging(jobseekersOne)).toMatchObject({
      totalFiltered: 10,
      totalPages: 3,
      hasNextPage: true,
    });
    expect(names(jobseekersThree)).toEqual([
      "R7 paging 09.pdf",
      "R7 paging 10.pdf",
    ]);
    expect(paging(jobseekersThree)).toMatchObject({
      totalFiltered: 10,
      totalPages: 3,
      hasNextPage: false,
    });
    const clientsSmall = await ask({
      recipientTypeFilter: "client",
      page: "2",
      limit: "2",
    });
    expect(names(clientsSmall)).toEqual([
      "R7 paging 13.pdf",
      "R7 paging 14.pdf",
    ]);
    const nobody = await ask({
      recipientTypeFilter: "client",
      fileNameFilter: "R7 paging 01",
    });
    expect(names(nobody)).toEqual([]);
    expect(paging(nobody)).toMatchObject({ totalFiltered: 0, totalPages: 0 });
    await pin(LIST, 2, "the recipient type filter before paging", {
      "client, page 1 of 10": {
        names: names(clients),
        pagination: paging(clients),
      },
      "client, page 2 of 2": {
        names: names(clientsSmall),
        pagination: paging(clientsSmall),
      },
      "jobseeker, page 1 of 4": {
        names: names(jobseekersOne),
        pagination: paging(jobseekersOne),
      },
      "jobseeker, page 3 of 4": {
        names: names(jobseekersThree),
        pagination: paging(jobseekersThree),
      },
      "client, a file name that is a jobseeker's": {
        names: names(nobody),
        pagination: paging(nobody),
      },
    });
  });

  it("the answer of one page is the same document objects as before (one is read in full)", async () => {
    const r = await ask({ recipientTypeFilter: "client", limit: "1" });
    const full = answered({
      ...r,
      json: {
        ...r.json,
        documents: r.json.documents.map((d: any) => ({ ...d, id: "<id>" })),
      },
    });
    await pin(LIST, 3, "a document of the type filter in full", full);
  });
});
