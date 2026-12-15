import { describe, expect, it } from "vitest";
import { onePerJobseeker } from "../../../client/src/pages/TimesheetManagement/functions/onePerJobseeker";
import type { AssignmentRecord } from "../../../client/src/services/api/position";

// One card per person on the bulk timesheet page (inbox 154): a person assigned to a position twice showed twice.
const a = (
  id: string,
  profile: string,
  status: AssignmentRecord["status"],
  start: string
): AssignmentRecord =>
  ({
    id,
    candidate_id: `user-${profile}`,
    start_date: start,
    status,
    created_at: "",
    updated_at: "",
    jobseekerProfile: { id: profile, first_name: profile, last_name: "" },
  }) as unknown as AssignmentRecord;

describe("onePerJobseeker", () => {
  it("keeps the active assignment of a person assigned twice, in the list's order", () => {
    const list = [
      a("1", "p1", "completed", "2026-05-03"),
      a("2", "p2", "active", "2026-01-01"),
      a("3", "p1", "active", "2026-11-22"),
    ];
    expect(onePerJobseeker(list).map((x) => x.id)).toEqual(["2", "3"]);
  });

  it("no active one: the upcoming one, else the latest start", () => {
    expect(
      onePerJobseeker([
        a("1", "p1", "completed", "2026-12-01"),
        a("2", "p1", "upcoming", "2027-01-01"),
      ]).map((x) => x.id)
    ).toEqual(["2"]);
    expect(
      onePerJobseeker([
        a("1", "p1", "completed", "2026-05-01"),
        a("2", "p1", "completed", "2026-09-01"),
      ]).map((x) => x.id)
    ).toEqual(["2"]);
  });

  it("people assigned once are all kept", () => {
    const list = [
      a("1", "p1", "active", "2026-01-01"),
      a("2", "p2", "upcoming", "2027-01-01"),
    ];
    expect(onePerJobseeker(list)).toEqual(list);
  });
});
