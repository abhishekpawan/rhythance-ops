// Inbox 159 (DEV-12): the fields only staff set are dropped from a jobseeker's own create or update, and nothing else is.
import { describe, expect, it } from "vitest";
import {
  JOBSEEKER_STAFF_ONLY_FIELDS,
  withoutStaffOnlyFields,
} from "../../src/utils/jobseekerStaffFields";
import {
  JOBSEEKER_VIEW_ROLES,
  JOBSEEKER_WRITE_ROLES,
} from "../../src/config/jobseekerRoles";

describe("withoutStaffOnlyFields", () => {
  it("drops the employee number and every pay, payment and overtime field, keeps the rest, and leaves the input alone", () => {
    const body: Record<string, unknown> = {
      firstName: "Sam",
      city: "Toronto",
      documents: [{ documentType: "sin" }],
      verificationStatus: "verified",
    };
    for (const field of JOBSEEKER_STAFF_ONLY_FIELDS) body[field] = "x";
    const kept = withoutStaffOnlyFields(body);
    expect(kept).toEqual({
      firstName: "Sam",
      city: "Toronto",
      documents: [{ documentType: "sin" }],
      verificationStatus: "verified",
    });
    expect(Object.keys(body)).toHaveLength(
      4 + JOBSEEKER_STAFF_ONLY_FIELDS.length
    );
  });

  it("names the twelve fields the server reads for pay, payment, hours cap, overtime and the employee number", () => {
    expect([...JOBSEEKER_STAFF_ONLY_FIELDS].sort()).toEqual(
      [
        "billRate",
        "cashDeduction",
        "employeeId",
        "hstGst",
        "overtimeBillRate",
        "overtimeEnabled",
        "overtimeHours",
        "overtimePayRate",
        "payRate",
        "payrateType",
        "paymentMethod",
        "sinPayrollHoursCap",
      ].sort()
    );
  });
});

describe("the role lists", () => {
  it("write roles are a subset of view roles, and sales is in neither", () => {
    for (const role of JOBSEEKER_WRITE_ROLES)
      expect(JOBSEEKER_VIEW_ROLES).toContain(role);
    expect(JOBSEEKER_WRITE_ROLES).toEqual([
      "admin",
      "recruiter",
      "recruiter_manager",
      "recruiter_director",
    ]);
    expect(JOBSEEKER_VIEW_ROLES).not.toContain("sales");
    expect(JOBSEEKER_WRITE_ROLES).not.toContain("sales");
  });
});
