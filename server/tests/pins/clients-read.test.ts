// API pins for the five client reads (R-6, recorded on the code as it is, before the split):
//   GET /api/clients            the list: paging, the search box and the eight column filters
//   GET /api/clients/:id        one client
//   GET /api/clients/drafts     every draft of everybody, with who made and who last changed it
//   GET /api/clients/draft      "the latest draft of the signed-in person": never reached, see the test
//   GET /api/clients/draft/:id  one draft, any draft (drafts are shared, inbox 94)
//
// All five are `authorizeRoles(["admin", "recruiter"])`: every one of the eight staff accounts is let in (the screens
// show the list to five of them), a jobseeker is refused with a 403. The reads that depend on "now" (the inactive flag)
// run on the server whose clock stands still. Writes only on the drafts this file makes (company name "R6 ...").
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { matrix, noTokenAnswers, pin, STAFF_ROLES } from "./module-helpers";
import {
  answerOfRun,
  call,
  CLIENT,
  makeDraft,
  NO_SUCH_ID,
  sweepClients,
} from "./client-helpers";

const LIST = "api-clients-list";
const ONE = "api-clients-get";
const DRAFTS = "api-clients-drafts";
const DRAFT = "api-clients-draft";

const ask = async (path: string, who: "admin" | "recruiter" = "admin") =>
  answerOfRun(await call(who, path, { fixedClock: true }));
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();

describe("GET /api/clients", () => {
  beforeAll(() => sweepClients());

  it("every staff account gets the same list, the newest client first; a jobseeker, no token and a bad token are refused", async () => {
    const out = await matrix("/api/clients", STAFF_ROLES, {
      fixedClock: true,
    });
    expect(out.refused.jobseeker.status).toBe(403);
    await pin(LIST, 1, "the default list for every role", {
      ...out,
      ...(await noTokenAnswers("/api/clients")),
    });
  });

  it("the search box looks in company name, first contact, first email, short code and list name", async () => {
    const cases: Array<[string, string]> = [
      ["company name", "Quebec"],
      ["first contact", "Pat Pra"],
      ["first email", "nora.north"],
      ["short code", "pw"],
      ["list name", "Prairie Foods"],
      ["spaces around the text", "  Northwind  "],
      ["only spaces", "   "],
      ["nothing matches", "no-such-client"],
      ["a comma and a filter written into the text", "zzz,id.not.is.null"],
      ["a percent sign", "%"],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, term] of cases)
      out[name] = await ask(`/api/clients?${qs({ searchTerm: term })}`);
    await pin(LIST, 2, "the search box", out);
  });

  it("each column filter, and two of them together", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["company name", { companyNameFilter: "test" }],
      ["short code", { shortCodeFilter: "n" }],
      ["list name", { listNameFilter: "ware" }],
      ["contact", { contactFilter: "pat" }],
      ["email", { emailFilter: "example.test" }],
      ["mobile", { mobileFilter: "0122" }],
      ["payment method", { paymentMethodFilter: "cheque" }],
      ["pay cycle", { paymentCycleFilter: "weekly" }],
      [
        "payment method and pay cycle",
        {
          paymentMethodFilter: "Cheque",
          paymentCycleFilter: "Weekly - 1",
        },
      ],
      [
        "a filter and the search box",
        {
          searchTerm: "Test",
          paymentMethodFilter: "Cheque",
        },
      ],
      ["a filter that matches nothing", { companyNameFilter: "zzz" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(`/api/clients?${qs(q)}`);
    await pin(LIST, 3, "the column filters", out);
  });

  it("paging: pages of two, past the last page, and the values the server does not guard", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["page 1 of 2", { page: "1", limit: "2" }],
      ["page 2 of 2", { page: "2", limit: "2" }],
      ["page 3, past the end", { page: "3", limit: "2" }],
      [
        "a filter and paging",
        { companyNameFilter: "test", limit: "3", page: "2" },
      ],
      ["limit 1", { limit: "1" }],
      ["a limit larger than the table", { limit: "500" }],
      ["page 0", { page: "0", limit: "2" }],
      ["a negative page", { page: "-1", limit: "2" }],
      ["limit 0", { limit: "0" }],
      ["limit not a number", { limit: "abc" }],
      ["page not a number", { page: "abc" }],
      ["a decimal limit", { limit: "2.9" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases)
      out[name] = await ask(`/api/clients?${qs(q)}`);
    await pin(LIST, 4, "paging", out);
  });
});

describe("GET /api/clients/:id", () => {
  it("every staff account reads a client the same way (the inactive flag from the stopped clock); a jobseeker is refused", async () => {
    const out = {
      northwind: await matrix(`/api/clients/${CLIENT.northwind}`, STAFF_ROLES, {
        fixedClock: true,
      }),
      "the one not touched since September": await ask(
        `/api/clients/${CLIENT.prairie}`
      ),
      quebec: await ask(`/api/clients/${CLIENT.quebec}`),
    };
    expect(out.northwind.refused.jobseeker.status).toBe(403);
    await pin(ONE, 1, "one client", {
      ...out,
      ...(await noTokenAnswers(`/api/clients/${CLIENT.northwind}`)),
    });
  });

  it("an id nobody has and something that is not an id are both a 404", async () => {
    await pin(ONE, 2, "no such client", {
      "an id nobody has": await ask(`/api/clients/${NO_SUCH_ID}`),
      "not an id": await ask("/api/clients/not-an-id"),
      "an id with a letter too many": await ask(
        `/api/clients/${CLIENT.northwind}x`
      ),
    });
  });
});

describe("the draft reads", () => {
  const made: Record<string, Record<string, any>> = {};
  beforeAll(async () => {
    await sweepClients();
    made.alpha = await makeDraft("admin", "Draft Alpha", {
      shortCode: "DA",
      listName: "Northwind",
      contactPersonName1: "Ann Alpha",
    });
    made.beta = await makeDraft("recruiter_manager", "Draft Beta", {
      shortCode: "DB",
      contactPersonName1: "Ben Beta",
    });
    made.gamma = await makeDraft("accountant_manager", "Draft Gamma", {
      shortCode: "DG",
      listName: "Prairie",
      contactPersonName1: "Gus Gamma",
    });
    // the second draft's last change is the admin's, so the list shows a maker and a different last editor
    const r = await call("admin", `/api/clients/draft/${made.beta.id}`, {
      method: "PUT",
      body: { companyName: made.beta.companyName, notes: "R6-PIN" },
    });
    expect(r.status, r.text).toBe(200);
  });
  afterAll(() => sweepClients());

  it("GET /drafts: every staff account sees every draft, newest change first; a jobseeker is refused", async () => {
    const out = await matrix("/api/clients/drafts", STAFF_ROLES);
    expect(out.refused.jobseeker.status).toBe(403);
    await pin(DRAFTS, 1, "the default list for every role", {
      ...out,
      ...(await noTokenAnswers("/api/clients/drafts")),
    });
  });

  it("GET /drafts: the search box, the column filters, the two dates, the maker and last editor", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const cases: Array<[string, Record<string, string>]> = [
      ["search: company name", { search: "Gamma" }],
      ["search: short code", { search: "db" }],
      ["search: list name", { search: "prairie" }],
      ["search: contact", { search: "ann a" }],
      ["search: nothing", { search: "no-such-draft" }],
      ["company name", { companyNameFilter: "Draft B" }],
      ["short code", { shortCodeFilter: "DG" }],
      ["list name", { listNameFilter: "north" }],
      ["contact", { contactPersonFilter: "ben" }],
      ["maker, by name", { creatorFilter: "test accountant" }],
      ["maker, by email", { creatorFilter: "recruiter.manager@" }],
      ["last editor, by name", { updaterFilter: "test admin" }],
      ["maker nobody has", { creatorFilter: "nobody" }],
      ["updated today", { dateFilter: today }],
      ["updated long ago", { dateFilter: "2020-01-01" }],
      ["created today", { createdDateFilter: today }],
      ["created long ago", { createdDateFilter: "2020-01-01" }],
      ["a date that is not a date", { dateFilter: "yesterday" }],
      ["page 1 of 2", { limit: "2", page: "1" }],
      ["page 2 of 2", { limit: "2", page: "2" }],
      [
        "maker filter and paging (the count is the page's)",
        {
          creatorFilter: "test",
          limit: "2",
          page: "1",
        },
      ],
      ["limit not a number", { limit: "abc" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases) {
      const r = await call("admin", `/api/clients/drafts?${qs(q)}`);
      out[name] = answerOfRun(r);
    }
    await pin(DRAFTS, 2, "search, filters, dates and paging", out);
  });

  it("GET /draft is never reached: GET /:id is registered first and takes 'draft' for an id, so every staff account is told there is no such client", async () => {
    const out = await matrix("/api/clients/draft", STAFF_ROLES);
    expect(out.answer.status).toBe(404);
    await pin(DRAFT, 1, "the latest-draft route answers as a client id", {
      ...out,
      ...(await noTokenAnswers("/api/clients/draft")),
    });
  });

  it("GET /draft/:id: every staff account reads any draft, whoever made it (inbox 94: drafts are shared; until R-6b everybody but the maker got a 403); unknown ids", async () => {
    const out: Record<string, unknown> = {};
    for (const role of STAFF_ROLES) {
      const r = await call(role, `/api/clients/draft/${made.alpha.id}`);
      out[role] = { status: r.status, answer: answerOfRun(r).answer };
    }
    for (const role of STAFF_ROLES) {
      expect((out[role] as any).status, role).toBe(200);
      expect(out[role], role).toEqual(out.admin);
    }
    const jobseeker = await call(
      "jobseeker",
      `/api/clients/draft/${made.alpha.id}`
    );
    expect(jobseeker.status).toBe(403);
    await pin(DRAFT, 2, "one draft, by who asks", {
      ...out,
      jobseeker: answerOfRun(jobseeker),
      "an id nobody has": answerOfRun(
        await call("admin", `/api/clients/draft/${NO_SUCH_ID}`)
      ),
      "not an id": answerOfRun(
        await call("admin", "/api/clients/draft/not-an-id")
      ),
      ...(await noTokenAnswers(`/api/clients/draft/${made.alpha.id}`)),
    });
  });
});
