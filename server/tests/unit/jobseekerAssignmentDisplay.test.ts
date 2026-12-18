// R-9b step 4 (inbox 178): how a jobseeker's position is described on the profile view and on the jobseeker's own positions
// page, written once. The words come from a fake `t` that returns the key and the count, so the rule is what is checked.
import { describe, expect, it } from "vitest";
import {
  assignmentBadgeClass,
  assignmentStatusText,
  formatAssignmentDuration,
} from "../../../client/src/pages/JobseekerManagement/assignmentDisplay";

const t = (key: string, vars?: Record<string, string | number>) =>
  vars ? `${key}:${vars.count}` : key;

describe("formatAssignmentDuration", () => {
  it("counts days under 30, months under 365 and years after, singular for one", () => {
    expect(formatAssignmentDuration("2026-01-01", "2026-01-02", t)).toBe(
      "jobSeekerPositions.duration.days:1"
    );
    expect(formatAssignmentDuration("2026-01-01", "2026-01-11", t)).toBe(
      "jobSeekerPositions.duration.days_plural:10"
    );
    expect(formatAssignmentDuration("2026-01-01", "2026-02-05", t)).toBe(
      "jobSeekerPositions.duration.months:1"
    );
    expect(formatAssignmentDuration("2026-09-01", "2027-03-31", t)).toBe(
      "jobSeekerPositions.duration.months_plural:7"
    );
    expect(formatAssignmentDuration("2025-01-01", "2026-01-02", t)).toBe(
      "jobSeekerPositions.duration.years:1"
    );
    expect(formatAssignmentDuration("2020-01-01", "2026-06-01", t)).toBe(
      "jobSeekerPositions.duration.years_plural:6"
    );
  });

  it("takes the day as written, whatever the time zone (a date at midnight UTC is the same day)", () => {
    expect(
      formatAssignmentDuration("2026-09-01T00:00:00.000Z", "2027-03-31", t)
    ).toBe("jobSeekerPositions.duration.months_plural:7");
  });
});

describe("assignmentBadgeClass and assignmentStatusText", () => {
  it("map the backend's statuses to the stylesheet's names and the words", () => {
    expect(assignmentBadgeClass({ status: "active" })).toBe(
      "jsp-status-badge current"
    );
    expect(assignmentBadgeClass({ status: "completed" })).toBe(
      "jsp-status-badge past"
    );
    expect(assignmentBadgeClass({ status: "upcoming" })).toBe(
      "jsp-status-badge future"
    );
    expect(assignmentBadgeClass({ status: "paused" })).toBe(
      "jsp-status-badge paused"
    );
    expect(assignmentStatusText({ status: "active" }, t)).toBe(
      "jobSeekerPositions.status.active"
    );
    expect(assignmentStatusText({ status: "completed" }, t)).toBe(
      "jobSeekerPositions.status.completed"
    );
    expect(assignmentStatusText({ status: "upcoming" }, t)).toBe(
      "jobSeekerPositions.status.upcoming"
    );
  });

  it("a status it does not know is shown as it is; none is Unknown", () => {
    expect(assignmentStatusText({ status: "paused" }, t)).toBe("paused");
    expect(assignmentStatusText({}, t)).toBe(
      "jobSeekerPositions.status.unknown"
    );
  });
});
