// GET /api/metrics/jobseekers/:candidateId/pay-table: a jobseeker's own timesheets as rows of date, position,
// hours and gross pay (spec ops/specs/2026-12-05-jobseeker-pay-table.md).
//
// Who may call it, worked out from the spec: a jobseeker, for their own id only, and only while the feature flag
// `jobseeker_pay_table` is on. Staff (admin and the recruiter roles) get 403 like another jobseeker, nobody with
// no token gets 401. The answer must never carry the agency's markup: exactly five keys per row.
//
// Expected values are worked out by hand from the seed (tests/seed/data.sql):
//   Sam Sinclair (sin): week ending 2026-11-14 Forklift Operator, 40 regular + 10 overtime h, 40 x 20 + 10 x 30 = 1100;
//                       week ending 2026-11-07 Warehouse Associate, 40 h x 20 = 800;
//                       week ending 2026-09-26 Line Cook Helper, 40 h x 20 = 800.
//   Hana Hybrid:        two timesheets in one week (20 h each, 20 x 20 = 400 each; the second one's stored pay of
//                       360 has a deduction taken off and must not show), so the order falls to the id, newest first.
//
// The flag is switched through the super admin's own route (which also empties the server's 30 second flag cache)
// and its stored row is removed again when the file ends, so the other files see the registry default (off).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { summarizePayroll } from "../../src/services/jobseekerPayroll";
import {
  jobseekerEmails,
  server,
  signupEmail,
  stack,
  staffEmails,
  supabase,
  tokenFor,
} from "../support/api";

const FLAG = "jobseeker_pay_table";
const ROW_KEYS = ["grossPay", "hours", "id", "positionTitle", "weekEndDate"];

const sub = (token: string): string =>
  JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).sub;
const idOf = async (email: string) => sub(await tokenFor(email));

const table = async (email: string, query = "", forId?: string) => {
  const token = await tokenFor(email);
  return server(
    `/api/metrics/jobseekers/${forId ?? sub(token)}/pay-table${query}`,
    { token }
  );
};

const service = () => ({
  token: stack().serviceKey,
  key: stack().serviceKey,
});

const setFlag = async (enabled: boolean) => {
  const r = await server(`/api/feature-flags/${FLAG}`, {
    method: "PUT",
    token: await tokenFor(staffEmails.superadmin),
    body: { enabled },
  });
  expect(r.status, r.text).toBe(200);
};
const clearFlag = async () => {
  const r = await server(`/api/feature-flags/${FLAG}`, {
    method: "DELETE",
    token: await tokenFor(staffEmails.superadmin),
  });
  expect(r.status, r.text).toBeLessThan(300);
};

beforeAll(clearFlag);
afterAll(clearFlag);

describe("flag off (the registry default)", () => {
  it("the jobseeker's own table is 404 Not available", async () => {
    const r = await table(jobseekerEmails.sin);
    expect(r.status, r.text).toBe(404);
    expect(r.json).toEqual({ error: "Not available" });
  });
  it("the role and own-id checks come first: another's id and staff are still 403", async () => {
    const other = await idOf(jobseekerEmails.cash);
    const r1 = await table(jobseekerEmails.sin, "", other);
    expect([r1.status, r1.json]).toEqual([403, { error: "Access denied" }]);
    const r2 = await table(staffEmails.admin);
    expect([r2.status, r2.json]).toEqual([403, { error: "Access denied" }]);
  });
});

describe("flag on", () => {
  beforeAll(() => setFlag(true));

  it("a jobseeker gets their own rows, newest week first, each with exactly the five keys", async () => {
    const r = await table(jobseekerEmails.sin);
    expect(r.status, r.text).toBe(200);
    expect(Object.keys(r.json).sort()).toEqual([
      "limit",
      "page",
      "rows",
      "total",
    ]);
    expect([r.json.page, r.json.limit, r.json.total]).toEqual([1, 10, 3]);
    const rows = r.json.rows as Array<Record<string, unknown>>;
    for (const row of rows) expect(Object.keys(row).sort()).toEqual(ROW_KEYS);
    expect(
      rows.map(({ weekEndDate, positionTitle, hours, grossPay }) => ({
        weekEndDate,
        positionTitle,
        hours,
        grossPay,
      }))
    ).toEqual([
      {
        weekEndDate: "2026-11-14",
        positionTitle: "Forklift Operator",
        hours: 50,
        grossPay: 1100,
      },
      {
        weekEndDate: "2026-11-07",
        positionTitle: "Warehouse Associate",
        hours: 40,
        grossPay: 800,
      },
      {
        weekEndDate: "2026-09-26",
        positionTitle: "Line Cook Helper",
        hours: 40,
        grossPay: 800,
      },
    ]);
    // nothing of the markup side anywhere in the answer
    expect(r.text).not.toMatch(
      /bill|client|invoice|deduction|markup|Northwind/i
    );
  });

  it("the pages add up to the dashboard's Gross Amount and Total No. Hours (same data, summarizePayroll)", async () => {
    const profile = await supabase(
      `/rest/v1/jobseeker_profiles?user_id=eq.${await idOf(jobseekerEmails.sin)}&select=id`,
      service()
    );
    const profileId = profile.json[0].id as string;
    const sheets = await supabase(
      `/rest/v1/timesheets?jobseeker_profile_id=eq.${profileId}&select=*`,
      service()
    );
    expect(sheets.status, sheets.text).toBe(200);
    const summary = summarizePayroll(sheets.json);

    const seen: Array<{ id: string; hours: number; grossPay: number }> = [];
    let total = 0;
    for (let page = 1; page <= 3; page++) {
      const r = await table(jobseekerEmails.sin, `?page=${page}&limit=1`);
      expect(r.status, r.text).toBe(200);
      expect([r.json.page, r.json.limit]).toEqual([page, 1]);
      expect(r.json.rows).toHaveLength(1);
      total = r.json.total;
      seen.push(...r.json.rows);
    }
    expect(total).toBe(sheets.json.length);
    expect(new Set(seen.map((row) => row.id)).size).toBe(3);
    expect(seen.reduce((sum, row) => sum + row.grossPay, 0)).toBeCloseTo(
      summary.grossAmount,
      2
    );
    expect(seen.reduce((sum, row) => sum + row.hours, 0)).toBeCloseTo(
      summary.totalHours,
      2
    );
    expect([summary.grossAmount, summary.totalHours]).toEqual([2700, 130]);
  });

  it("a page past the last row has no rows and still tells the total; bad paging falls back", async () => {
    const past = await table(jobseekerEmails.sin, "?page=9&limit=2");
    expect(past.status, past.text).toBe(200);
    expect(past.json).toEqual({ rows: [], page: 9, limit: 2, total: 3 });

    const second = await table(jobseekerEmails.sin, "?page=2&limit=2");
    expect(second.json.rows).toHaveLength(1);
    expect(second.json.rows[0].weekEndDate).toBe("2026-09-26");

    const big = await table(jobseekerEmails.sin, "?limit=500");
    expect([big.json.page, big.json.limit]).toEqual([1, 50]);
    for (const query of [
      "?page=abc&limit=xyz",
      "?page=0&limit=-3",
      "?page=1.5",
    ]) {
      const r = await table(jobseekerEmails.sin, query);
      expect([r.status, r.json.page, r.json.limit], query).toEqual([
        200, 1, 10,
      ]);
      expect(r.json.rows, query).toHaveLength(3);
    }
  });

  it("two timesheets of one week come newest id first, at gross pay before any deduction", async () => {
    const r = await table(jobseekerEmails.hybrid);
    expect(r.status, r.text).toBe(200);
    expect(r.json.total).toBe(2);
    const ids = r.json.rows.map((row: { id: string }) => row.id);
    expect(ids).toEqual([
      "00000000-0000-4000-8000-000000000055",
      "00000000-0000-4000-8000-000000000054",
    ]);
    expect(
      r.json.rows.map((row: { hours: number; grossPay: number }) => [
        row.hours,
        row.grossPay,
      ])
    ).toEqual([
      [20, 400],
      [20, 400],
    ]);
  });

  it("each jobseeker sees only their own timesheets", async () => {
    const cash = await table(jobseekerEmails.cash);
    expect(cash.json.total).toBe(1);
    expect(cash.json.rows[0].id).toBe("00000000-0000-4000-8000-000000000053");
    expect(cash.json.rows[0].grossPay).toBe(800);
    const sin = await table(jobseekerEmails.sin);
    expect(sin.json.rows.map((row: { id: string }) => row.id)).not.toContain(
      cash.json.rows[0].id
    );
  });

  it("another jobseeker's id is 403 Access denied", async () => {
    const other = await idOf(jobseekerEmails.cash);
    const r = await table(jobseekerEmails.sin, "", other);
    expect([r.status, r.json]).toEqual([403, { error: "Access denied" }]);
  });

  it("staff are refused too, whoever's id they ask for: 403 Access denied", async () => {
    const own = await idOf(jobseekerEmails.sin);
    for (const [role, email] of Object.entries(staffEmails)) {
      const r = await table(email, "", own);
      expect([role, r.status, r.json]).toEqual([
        role,
        403,
        { error: "Access denied" },
      ]);
    }
  });

  it("a jobseeker with no profile is 404 Candidate not found", async () => {
    const r = await table(signupEmail);
    expect([r.status, r.json]).toEqual([404, { error: "Candidate not found" }]);
  });

  it("no token is 401, a bad token 403", async () => {
    const own = await idOf(jobseekerEmails.sin);
    const path = `/api/metrics/jobseekers/${own}/pay-table`;
    expect((await server(path)).status).toBe(401);
    expect((await server(path, { token: "not-a-token" })).status).toBe(403);
  });
});

describe("flag switched off again", () => {
  it("is 404 Not available once more", async () => {
    await setFlag(false);
    const r = await table(jobseekerEmails.sin);
    expect([r.status, r.json]).toEqual([404, { error: "Not available" }]);
  });
});
