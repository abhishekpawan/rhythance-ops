// When an assignment's status moves (R-8b step 6): the one rule the four readers share, and the one difference the
// jobseeker's own list keeps. No database: the function only reads the dates and the status.
import { describe, expect, it } from "vitest";
import { dueStatus } from "../../src/services/position.assignmentStatus";

const TODAY = "2026-06-10";
const a = (status: string, start: string | null, end: string | null) => ({
  status,
  start_date: start,
  end_date: end,
});

describe("dueStatus", () => {
  it("an end date before today completes it, whatever its status", () => {
    expect(dueStatus(a("active", "2026-01-01", "2026-06-09"), TODAY)).toBe(
      "completed"
    );
    expect(dueStatus(a("upcoming", "2026-01-01", "2026-06-09"), TODAY)).toBe(
      "completed"
    );
    expect(dueStatus(a("completed", "2026-01-01", "2026-06-09"), TODAY)).toBe(
      "completed"
    );
  });
  it("an end date of today or later, or none, does not complete it", () => {
    expect(dueStatus(a("active", "2026-01-01", TODAY), TODAY)).toBeNull();
    expect(
      dueStatus(a("active", "2026-01-01", "2027-01-01"), TODAY)
    ).toBeNull();
    expect(dueStatus(a("active", "2026-01-01", null), TODAY)).toBeNull();
  });
  it("an upcoming one whose start date is today or before becomes active", () => {
    expect(dueStatus(a("upcoming", TODAY, "2027-01-01"), TODAY)).toBe("active");
    expect(dueStatus(a("upcoming", "2026-06-01", null), TODAY)).toBe("active");
  });
  it("an upcoming one that starts later stays; an active one with a past start stays; no start date stays", () => {
    expect(
      dueStatus(a("upcoming", "2026-06-11", "2027-01-01"), TODAY)
    ).toBeNull();
    expect(dueStatus(a("active", "2026-01-01", null), TODAY)).toBeNull();
    expect(dueStatus(a("upcoming", null, null), TODAY)).toBeNull();
  });
  it("dates with a time are read by their day", () => {
    expect(
      dueStatus(a("active", "2026-01-01", "2026-06-09T23:59:00Z"), TODAY)
    ).toBe("completed");
    expect(dueStatus(a("upcoming", "2026-06-10T09:00:00Z", null), TODAY)).toBe(
      "active"
    );
  });
  it("odd: with both dates passed an upcoming one is completed, but on the jobseeker's list (expiredOnlyIfActive) it becomes active", () => {
    const both = a("upcoming", "2026-01-01", "2026-06-09");
    expect(dueStatus(both, TODAY)).toBe("completed");
    expect(dueStatus(both, TODAY, { expiredOnlyIfActive: true })).toBe(
      "active"
    );
  });
  it("on the jobseeker's list an active one past its end is still completed, and the others are as they were", () => {
    const options = { expiredOnlyIfActive: true };
    expect(
      dueStatus(a("active", "2026-01-01", "2026-06-09"), TODAY, options)
    ).toBe("completed");
    expect(
      dueStatus(a("completed", "2026-01-01", "2026-06-09"), TODAY, options)
    ).toBeNull();
    expect(
      dueStatus(a("upcoming", "2026-06-01", "2027-01-01"), TODAY, options)
    ).toBe("active");
  });
});
