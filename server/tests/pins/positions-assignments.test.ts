// API pins for the two assignment reads (R-8, recorded on the code as it is, before the split):
//   GET /api/positions/:id/assignments                  the jobseekers on one position, with their profile
//   GET /api/positions/candidate/:candidateId/assignments   one jobseeker's positions, filtered and paged
//
// The first is `authorizeRoles(["admin", "recruiter"])`: all eight staff accounts, a jobseeker gets 403. The second adds
// `jobseeker`: the eight staff accounts read any jobseeker's positions, every field; a jobseeker reads only their own id
// (the id in the address is the account's user id), without the pay rates, the bill rate and the markup of each position,
// and gets 403 for any other id before anything is read (since DEV-11, inbox 127; before, a jobseeker read anyone's
// positions with the agency's money). The reads that depend on "now" run on the server whose clock stands still; both
// reads move expired and started assignments on (a read that writes, in the background).
//
// Writes only on positions this file makes (title "R8 ...").
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { JOBSEEKERS } from "../support/api";
import { matrix, noTokenAnswers, pin, STAFF_ROLES } from "./module-helpers";
import {
  ask,
  assign,
  assignmentRows,
  call,
  jobseekerId,
  makePosition,
  NO_SUCH_ID,
  patch,
  POSITION,
  sweepPositions,
} from "./position-helpers";

const BYPOSITION = "api-positions-assignments";
const BYCANDIDATE = "api-positions-candidate-assignments";
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();

beforeAll(sweepPositions);
// a test that made assignments must not leave them for the next one to read
afterEach(sweepPositions);
afterAll(sweepPositions);

describe("GET /api/positions/:id/assignments", () => {
  it("every staff account gets the same list (the profile of each jobseeker with it); a jobseeker, no token and a bad token are refused", async () => {
    const out = await matrix(
      `/api/positions/${POSITION.warehouse}/assignments`,
      STAFF_ROLES,
      { fixedClock: true }
    );
    expect(out.refused.jobseeker.status).toBe(403);
    await pin(BYPOSITION, 1, "the assignments of the warehouse position", {
      ...out,
      ...(await noTokenAnswers(
        `/api/positions/${POSITION.warehouse}/assignments`
      )),
    });
  });

  it("the filters: a status, only the active ones, both together; a position with none; a position nobody has; not an id", async () => {
    const base = (id: string) => `/api/positions/${id}/assignments`;
    const out: Record<string, unknown> = {
      "the ended position (one completed)": await ask(base(POSITION.lineCook)),
      "the completed ones": await ask(
        `${base(POSITION.lineCook)}?${qs({ status: "completed" })}`
      ),
      "activeOnly drops the completed": await ask(
        `${base(POSITION.lineCook)}?${qs({ activeOnly: "true" })}`
      ),
      "status wins over activeOnly": await ask(
        `${base(POSITION.warehouse)}?${qs({ status: "completed", activeOnly: "true" })}`
      ),
      "a status nobody has": await ask(
        `${base(POSITION.warehouse)}?${qs({ status: "upcoming" })}`
      ),
      "activeOnly with a value that is not true": await ask(
        `${base(POSITION.warehouse)}?${qs({ activeOnly: "yes" })}`
      ),
      "the invoicing-only position (none)": await ask(base(POSITION.training)),
      "a position nobody has": await ask(base(NO_SUCH_ID)),
      "not an id": await ask(base("not-an-id")),
    };
    await pin(BYPOSITION, 2, "filters", out);
  });

  it("an assignment past its end date is left out and closed; one past its start date is started; the profile carries the inactive flag", async () => {
    const made = await makePosition("admin", "sync", { numberOfPositions: 4 });
    for (const key of ["sin", "cash", "hybrid", "hybridEt"] as const)
      expect(
        (await assign("admin", made.id, jobseekerId(key), { sendEmail: false }))
          .status
      ).toBe(200);
    const rows = await assignmentRows(made.id);
    // sin: ended before the stopped clock; cash: upcoming, its start already passed; hybrid: still running
    const byCandidate = (key: keyof typeof JOBSEEKERS) =>
      rows.find((r) => r.candidate_id === jobseekerId(key))!;
    await patch("position_candidate_assignments", byCandidate("sin").id, {
      start_date: "2026-01-05",
      end_date: "2026-06-30",
    });
    await patch("position_candidate_assignments", byCandidate("cash").id, {
      start_date: "2026-11-02",
      end_date: "2027-06-30",
      status: "upcoming",
    });
    const active = await ask(
      `/api/positions/${made.id}/assignments?${qs({ activeOnly: "true" })}`
    );
    await new Promise((r) => setTimeout(r, 600));
    const after = await assignmentRows(made.id);
    const all = await ask(`/api/positions/${made.id}/assignments`);
    // the rows made one after another can share a stamp to the millisecond, so the answer's order is not a fixed one:
    // the pin keeps them by jobseeker
    const strip = (v: any) => {
      const out = JSON.parse(
        JSON.stringify(v, (k, x) =>
          [
            "id",
            "position_id",
            "created_by_user_id",
            "updated_by_user_id",
            "jobseeker_profile_id",
          ].includes(k) && typeof x === "string"
            ? "<id>"
            : x
        )
      );
      out.answer.assignments.sort((a: any, b: any) =>
        a.candidate_id < b.candidate_id ? -1 : 1
      );
      return out;
    };
    await pin(BYPOSITION, 3, "expired and started assignments", {
      activeOnly: strip(active),
      stored: after.map((a) => ({
        candidate: Object.entries(JOBSEEKERS).find(
          ([, v]) => v.id === a.candidate_id
        )?.[0],
        start_date: a.start_date,
        end_date: a.end_date,
        status: a.status,
      })),
      without: strip(all).answer.assignments.map((a: any) => ({
        candidate: a.candidate_id,
        status: a.status,
        inactive: a.jobseekerProfile?.is_inactive,
      })),
    });
  });
});

describe("GET /api/positions/candidate/:candidateId/assignments", () => {
  const sin = () =>
    `/api/positions/candidate/${jobseekerId("sin")}/assignments`;

  it("every staff account gets the same answer; the candidate, the counts per status and the pages", async () => {
    const out = await matrix(sin(), STAFF_ROLES, { fixedClock: true });
    // the only account left out of the staff list is the jobseeker whose id it is: let in, not refused (inbox 127)
    expect(out.refused.jobseeker.status).toBe(200);
    const others: Record<string, unknown> = {};
    for (const key of ["cash", "hybrid", "corp", "hybridEt"] as const)
      others[key] = await ask(
        `/api/positions/candidate/${jobseekerId(key)}/assignments`
      );
    await pin(BYCANDIDATE, 1, "each seeded candidate", {
      sin: { allowed: out.allowed, answer: out.answer },
      others,
      ...(await noTokenAnswers(sin())),
    });
  });

  it("a jobseeker asks for their own id and gets their positions without the agency's money; another person's id, and an id nobody has, is a 403 before anything is read", async () => {
    const own = await call("js:sin", sin(), { fixedClock: true });
    const staffOnOwn = await call("admin", sin(), { fixedClock: true });
    const cashId = jobseekerId("cash");
    const otherPath = `/api/positions/candidate/${cashId}/assignments`;
    const other = await call("js:sin", otherPath, { fixedClock: true });
    const nobody = await call(
      "js:sin",
      `/api/positions/candidate/${NO_SUCH_ID}/assignments`,
      { fixedClock: true }
    );
    const signupOnOthers = await call("js:signup", sin(), { fixedClock: true });
    expect(own.status).toBe(200);
    expect(other.status).toBe(403);
    expect(nobody.status).toBe(403);
    expect(signupOnOthers.status).toBe(403);
    // the same answer as the staff account's, but for the money fields of each position
    const money = [
      "regularPayRate",
      "premiumPayRate",
      "billRate",
      "markup",
      "overtimeBillRate",
      "overtimePayRate",
    ];
    const staffWithoutMoney = JSON.parse(
      JSON.stringify(staffOnOwn.json, (k, v) =>
        money.includes(k) ? undefined : v
      )
    );
    expect(staffOnOwn.json.assignments.length).toBeGreaterThan(0);
    expect(own.json).toEqual(staffWithoutMoney);
    for (const a of own.json.assignments)
      for (const field of money)
        expect(a.position, field).not.toHaveProperty(field);
    // staff still get every field
    for (const field of money)
      expect(staffOnOwn.json.assignments[0].position, field).toHaveProperty(
        field
      );
    const signup = await call(
      "js:signup",
      `/api/positions/candidate/${NO_SUCH_ID}/assignments`,
      { fixedClock: true }
    );
    await pin(BYCANDIDATE, 2, "a jobseeker asking", {
      ownId: await ask(sin(), "js:sin"),
      anotherPersonsId: await ask(otherPath, "js:sin"),
      "an id nobody has": await ask(
        `/api/positions/candidate/${NO_SUCH_ID}/assignments`,
        "js:sin"
      ),
      sameAsStaffButTheMoney: { own: true },
      "a jobseeker with no profile asking for an id nobody has": {
        status: signup.status,
        answer: signup.json,
      },
      "what a jobseeker's answer shows of each position": Object.keys(
        (await ask(sin(), "js:sin")).answer.assignments[0].position
      ),
    });
  });

  it("the filters: status, dates, search, employment type, category; the status counts ignore them", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["status active", { status: "active" }],
      ["status completed", { status: "completed" }],
      ["status upcoming", { status: "upcoming" }],
      ["status all", { status: "all" }],
      ["status that is not one", { status: "pending" }],
      ["start date from", { startDate: "2026-09-10" }],
      ["end date to", { endDate: "2026-12-31" }],
      ["search: the title", { search: "forklift" }],
      ["search: the client", { search: "Prairie" }],
      ["search: the city", { search: "toronto" }],
      ["search: the code", { search: "nw00" }],
      ["search: nothing", { search: "zzz" }],
      ["search: spaces", { search: "   " }],
      ["employment type Full-Time", { employmentType: "Full-Time" }],
      ["employment type Part-Time", { employmentType: "Part-Time" }],
      ["employment type Contract", { employmentType: "Contract" }],
      ["employment type anything else", { employmentType: "Casual" }],
      ["category Warehouse", { positionCategory: "Warehouse" }],
      ["category Food", { positionCategory: "Food" }],
      ["category AZ", { positionCategory: "AZ" }],
      ["category DZ", { positionCategory: "DZ" }],
      ["category Admin", { positionCategory: "Admin" }],
      ["category General Labour", { positionCategory: "General Labour" }],
      ["category all", { positionCategory: "all" }],
      [
        "a filter and a status",
        { status: "active", positionCategory: "Warehouse" },
      ],
      ["a comma and brackets in the search", { search: "a,b)(" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases) out[name] = await ask(`${sin()}?${qs(q)}`);
    await pin(BYCANDIDATE, 3, "filters", out);
  });

  it("paging: pages of one and two, past the end, and the values the server does not guard (the total ignores the position filters)", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["page 1 of 3", { limit: "1" }],
      ["page 2 of 3", { limit: "1", page: "2" }],
      ["page 3 of 3", { limit: "1", page: "3" }],
      ["page 4, past the end", { limit: "1", page: "4" }],
      ["pages of two", { limit: "2" }],
      [
        "a filter and a page",
        { limit: "1", page: "2", positionCategory: "Warehouse" },
      ],
      ["page 0", { page: "0" }],
      ["a negative page", { page: "-1" }],
      ["limit 0", { limit: "0" }],
      ["a negative limit", { limit: "-1" }],
      ["limit not a number", { limit: "abc" }],
      ["page not a number", { page: "abc" }],
      ["a very large limit", { limit: "100000000" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases) out[name] = await ask(`${sin()}?${qs(q)}`);
    await pin(BYCANDIDATE, 4, "paging", out);
  });

  it("a candidate nobody has, something that is not an id, and an account with no profile are all 404", async () => {
    await pin(BYCANDIDATE, 5, "no such candidate", {
      "an id nobody has": await ask(
        `/api/positions/candidate/${NO_SUCH_ID}/assignments`
      ),
      "not an id": await ask("/api/positions/candidate/not-an-id/assignments"),
      "the admin's own id": await ask(
        "/api/positions/candidate/00000000-0000-4000-8000-000000000001/assignments"
      ),
    });
  });

  it("the read moves the assignments of the person on: an active one past its end date is completed, an upcoming one past its start is active", async () => {
    const made = await makePosition("admin", "cand", { numberOfPositions: 3 });
    const second = await makePosition("admin", "cand", {
      numberOfPositions: 3,
    });
    for (const p of [made, second])
      expect(
        (await assign("admin", p.id, jobseekerId("corp"), { sendEmail: false }))
          .status
      ).toBe(200);
    const [a] = await assignmentRows(made.id);
    const [b] = await assignmentRows(second.id);
    await patch("position_candidate_assignments", a.id, {
      start_date: "2026-01-05",
      end_date: "2026-06-30",
    });
    await patch("position_candidate_assignments", b.id, {
      start_date: "2026-11-02",
      end_date: "2027-06-30",
      status: "upcoming",
    });
    const r = await call(
      "admin",
      `/api/positions/candidate/${jobseekerId("corp")}/assignments`,
      { fixedClock: true }
    );
    await new Promise((x) => setTimeout(x, 600));
    const counts = r.json.statusCounts;
    const stored = [
      (await assignmentRows(made.id))[0].status,
      (await assignmentRows(second.id))[0].status,
    ];
    await pin(BYCANDIDATE, 6, "the read moves statuses", {
      statusCounts: counts,
      storedAfter: stored,
      listedStatuses: r.json.assignments.map((x: any) => x.status).sort(),
    });
  });
});
