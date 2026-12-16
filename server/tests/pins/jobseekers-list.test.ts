// API pins for GET /api/jobseekers, the All Jobseekers list (R-9, recorded on the code as it is, before the split).
//
// JOBSEEKER_VIEW_ROLES (inbox 158, DEV-12): the six roles of the screen (and the super admin) get the same answer; sales
// and a jobseeker get 403. The answer carries every profile's SIN number and billing e-mail. Read-only: the list is
// asked of the server whose clock stands still (10:00 on 17 November 2026 in Toronto), because `isInactive` (60 days)
// and the expiry-status filters count from today.
//
// The filters run in the database (`ilike`, `or`): a comma, a quote or a bracket in the search text is part of the
// filter string PostgREST reads, and a percent sign or an underscore is a wildcard; the pins store what each does today.
import { describe, expect, it } from "vitest";
import { matrix, noTokenAnswers, pin } from "./module-helpers";
import {
  call,
  NOT_VIEWERS,
  profileCount,
  SCREEN_READERS,
} from "./jobseeker-helpers";

const DIR = "api-jobseekers-list";
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
const path = (q: Record<string, string> = {}) =>
  `/api/jobseekers${Object.keys(q).length ? `?${qs(q)}` : ""}`;
const ask = (q: Record<string, string> = {}) =>
  call("admin", path(q), { fixedClock: true });

/** A short form of a list answer: who is on the page, in order, and the paging numbers. */
const brief = (r: { status: number; json: any; text: string }) =>
  r.status === 200
    ? {
        status: r.status,
        names: r.json.profiles.map((p: any) => p.name),
        pagination: r.json.pagination,
      }
    : { status: r.status, answer: r.json ?? r.text };

describe("GET /api/jobseekers", () => {
  it("the roles of the screen get the same list; sales, a jobseeker, no token and a bad token are refused", async () => {
    expect(await profileCount()).toBe(5);
    const all = await matrix(path(), SCREEN_READERS, { fixedClock: true });
    for (const role of [...NOT_VIEWERS, "jobseeker"])
      expect(all.refused[role].status, role).toBe(403);
    await pin(DIR, 1, "the default list for every role", {
      ...all,
      ...(await noTokenAnswers(path(), { fixedClock: true })),
    });
  });

  it("the column filters: each on its own", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["status pending", { statusFilter: "pending" }],
      ["status verified", { statusFilter: "verified" }],
      ["status rejected (none in the seed)", { statusFilter: "rejected" }],
      ["status all", { statusFilter: "all" }],
      ["status that is not a status", { statusFilter: "approved" }],
      ["name", { nameFilter: "sam" }],
      ["name by last name, any case", { nameFilter: "CASH" }],
      ["e-mail", { emailFilter: "hybrid" }],
      ["phone", { phoneFilter: "0113" }],
      ["location city", { locationFilter: "Montreal" }],
      ["location province", { locationFilter: "on" }],
      ["experience", { experienceFilter: "year" }],
      ["experience all", { experienceFilter: "all" }],
      ["employee id", { employeeIdFilter: "E-001" }],
      ["sin number", { sinNumberFilter: "9000" }],
      ["sin expiry (exact)", { sinExpiryFilter: "2026-12-20" }],
      ["work permit uci", { workPermitUciFilter: "1234567" }],
      ["work permit expiry (exact)", { workPermitExpiryFilter: "2026-12-01" }],
      ["created on a day", { createdDateFilter: "2026-07-10" }],
      ["updated on a day", { dateFilter: "2026-07-12" }],
      ["a date that is not a date", { dateFilter: "yesterday" }],
      ["creator filter (not implemented)", { creatorFilter: "admin" }],
      ["updater filter (not implemented)", { updaterFilter: "admin" }],
      ["unknown filter", { colour: "red" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases) out[name] = brief(await ask(q));
    await pin(DIR, 2, "the column filters", out);
  });

  it("the expiry-status filters count from the fixed day (17 November 2026)", async () => {
    const out: Record<string, unknown> = {};
    for (const key of [
      "sinExpiryStatusFilter",
      "workPermitExpiryStatusFilter",
    ]) {
      for (const v of [
        "expired",
        "expiring-30",
        "expiring-60",
        "expiring-90",
        "expiring-after-90",
        "all",
        "soon",
      ])
        out[`${key} ${v}`] = brief(await ask({ [key]: v }));
    }
    await pin(DIR, 3, "the expiry status filters", out);
  });

  it("the search box looks in the status, name, e-mail, phone, experience, employee id, city and province", async () => {
    const out: Record<string, unknown> = {};
    for (const search of [
      "sam",
      "pending",
      "toronto",
      "BC",
      "E-0013",
      "+1555555011",
      "3 years",
      "example.test",
      "  hana  ",
      "nobody",
    ])
      out[search] = brief(await ask({ search }));
    await pin(DIR, 4, "the search box", out);
  });

  it("text that looks like filter syntax: a comma, a bracket, a quote, a percent sign, an underscore and a star", async () => {
    const out: Record<string, unknown> = {};
    for (const text of [
      "a,b",
      "(sam)",
      '"sam"',
      "100%",
      "%",
      "_",
      "*",
      "sam,last_name.eq.Cashman",
      "sam)",
      "\\",
      "'; drop table x; --",
      "é",
    ]) {
      out[`search ${text}`] = brief(await ask({ search: text }));
      out[`name ${text}`] = brief(await ask({ nameFilter: text }));
      out[`location ${text}`] = brief(await ask({ locationFilter: text }));
      out[`e-mail ${text}`] = brief(await ask({ emailFilter: text }));
    }
    await pin(DIR, 5, "text that looks like filter syntax", out);
  });

  it("paging: two to a page, past the end, and the values the server does not guard", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, q] of [
      ["page 1 of 2 each", { page: "1", limit: "2" }],
      ["page 2", { page: "2", limit: "2" }],
      ["page 3", { page: "3", limit: "2" }],
      ["past the end", { page: "9", limit: "2" }],
      ["page 0", { page: "0", limit: "2" }],
      ["page -1", { page: "-1", limit: "2" }],
      ["page not a number", { page: "abc" }],
      ["limit 0", { limit: "0" }],
      ["limit -1", { limit: "-1" }],
      ["limit not a number", { limit: "abc" }],
      ["limit 2.5", { limit: "2.5" }],
      ["limit 1000", { limit: "1000" }],
      ["a filtered page", { statusFilter: "verified", page: "2", limit: "3" }],
    ] as Array<[string, Record<string, string>]>)
      out[name] = brief(await ask(q));
    await pin(DIR, 6, "paging", out);
  });

  it("a page of the list in full, as the screen reads it (inactive flag, pay fields, SIN and permit)", async () => {
    const r = await ask({ limit: "5" });
    expect(r.status).toBe(200);
    await pin(DIR, 7, "all five profiles in full", r.json);
  });

  it("a text sent twice is read as the first one is, as the other lists do", async () => {
    const r = await call("admin", "/api/jobseekers?search=sam&search=hana", {
      fixedClock: true,
    });
    await pin(DIR, 8, "a search sent twice", brief(r));
    expect(r.status).toBeDefined();
  });
});
