// Who reads whose positions, and what a jobseeker receives of them (DEV-11, inbox 127). The same rules are pinned through
// the API in tests/pins/positions-assignments.test.ts.
import { describe, expect, it, vi } from "vitest";

// The import below reaches `middleware/auth.ts`, which exits the process when the Supabase address or key is unset (CI
// runs the unit step with no environment). Fake local values, set before it runs (as in consentEntityAccess.test.ts).
vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
  process.env.SUPABASE_ANON_KEY = "unit-test-fake-key";
});
import {
  AGENCY_MONEY_FIELDS,
  candidateAssignmentsAccess,
  withoutAgencyMoney,
} from "../../src/routes/candidateAssignmentsAccess.js";

const user = (user_type: string, user_role: string[] = [], id = "u1") => ({
  id,
  user_metadata: { user_type, user_role },
});

describe("candidateAssignmentsAccess", () => {
  it("staff read any id: the admin and every recruiter-type role", () => {
    for (const roles of [[], ["bookkeeper"], ["sales"], ["recruiter_director"]])
      expect(
        candidateAssignmentsAccess(user("recruiter", roles), "someone-else")
      ).toBe("staff");
    expect(candidateAssignmentsAccess(user("admin"), "someone-else")).toBe(
      "staff"
    );
  });

  it("a jobseeker reads their own id only", () => {
    const js = user("jobseeker", [], "u1");
    expect(candidateAssignmentsAccess(js, "u1")).toBe("own");
    expect(candidateAssignmentsAccess(js, "u2")).toBe("denied");
    expect(candidateAssignmentsAccess(js, "")).toBe("denied");
    expect(candidateAssignmentsAccess(js, undefined)).toBe("denied");
    expect(candidateAssignmentsAccess(js, ["u1"])).toBe("denied");
  });

  it("no user, or a user with no id, is refused", () => {
    expect(candidateAssignmentsAccess(undefined, "u1")).toBe("denied");
    expect(
      candidateAssignmentsAccess(
        { id: "", user_metadata: { user_type: "jobseeker" } },
        ""
      )
    ).toBe("denied");
  });
});

describe("withoutAgencyMoney", () => {
  const position = () => ({
    id: "p1",
    title: "Warehouse",
    regularPayRate: "20",
    premiumPayRate: null,
    billRate: "35",
    markup: "75",
    overtimeEnabled: true,
    overtimeHours: "40",
    overtimeBillRate: "52.5",
    overtimePayRate: "30",
  });

  it("removes the pay rates, the bill rate and the markup and nothing else, keeping the order of the rest", () => {
    const [out] = withoutAgencyMoney([{ id: "a1", position: position() }]);
    for (const key of AGENCY_MONEY_FIELDS)
      expect(out.position).not.toHaveProperty(key);
    expect(out.position).toEqual({
      id: "p1",
      title: "Warehouse",
      overtimeEnabled: true,
      overtimeHours: "40",
    });
    expect(Object.keys(out.position!)).toEqual([
      "id",
      "title",
      "overtimeEnabled",
      "overtimeHours",
    ]);
  });

  it("covers the six money fields, leaves an assignment without a position alone and does not change what it is given", () => {
    expect([...AGENCY_MONEY_FIELDS].sort()).toEqual([
      "billRate",
      "markup",
      "overtimeBillRate",
      "overtimePayRate",
      "premiumPayRate",
      "regularPayRate",
    ]);
    const given = [
      { id: "a1", position: position() },
      { id: "a2", position: null },
    ];
    const out = withoutAgencyMoney(given);
    expect(out[1]).toEqual({ id: "a2", position: null });
    expect(given[0].position).toEqual(position());
  });
});
