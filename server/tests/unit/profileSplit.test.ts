// The pure parts of POST /api/profile/submit (services/profile.row.ts and profile.activity.ts, moved out of routes/profile.ts
// by R-9s): the row it inserts and the line it logs, with today's answers. A case that changes here changes behaviour: stop
// and ask. Nothing here reaches Supabase.
import { describe, expect, it } from "vitest";
import { buildProfileRow } from "../../src/services/profile.row.js";
import { submitProfileActivity } from "../../src/services/profile.activity.js";

const form = {
  firstName: "Sam",
  lastName: "Sinclair",
  dob: "1990-02-03",
  billingEmail: "bill@example.test",
  mobile: "+15550100",
  licenseNumber: "L123",
  passportNumber: "P123",
  sinNumber: "123456782",
  sinExpiry: "2030-01-01",
  workPermitUci: "UCI1",
  workPermitExpiry: "2029-01-01",
  businessNumber: "BN1",
  corporationName: "Sam Inc",
  street: "1 Main St",
  city: "Toronto",
  province: "ON",
  postalCode: "M1M1M1",
  workPreference: "Warehouse",
  bio: "Forklift",
  licenseType: "G",
  experience: "5",
  manualDriving: "Yes",
  availability: "Full-Time",
  weekendAvailability: true,
  payrateType: "Hourly",
  billRate: "30",
  payRate: "20",
  paymentMethod: "SIN direct deposit",
  hstGst: "13",
  cashDeduction: "10",
  overtimeEnabled: true,
  overtimeHours: "40",
  overtimeBillRate: "45",
  overtimePayRate: "30",
  employeeId: "GS000007",
  documents: [{ documentType: "sin" }],
};

describe("buildProfileRow", () => {
  it("maps the form to the columns, pending, created and updated by the caller, for the account it was given", () => {
    const row = buildProfileRow(form, "acct-1", "sam@example.test", "staff-1");
    expect(row).toMatchObject({
      user_id: "acct-1",
      first_name: "Sam",
      last_name: "Sinclair",
      dob: "1990-02-03",
      email: "sam@example.test",
      billing_email: "bill@example.test",
      mobile: "+15550100",
      license_number: "L123",
      passport_number: "P123",
      sin_number: "123456782",
      sin_expiry: "2030-01-01",
      work_permit_uci: "UCI1",
      work_permit_expiry: "2029-01-01",
      business_number: "BN1",
      corporation_name: "Sam Inc",
      street: "1 Main St",
      city: "Toronto",
      province: "ON",
      postal_code: "M1M1M1",
      work_preference: "Warehouse",
      bio: "Forklift",
      license_type: "G",
      experience: "5",
      manual_driving: "Yes",
      availability: "Full-Time",
      weekend_availability: true,
      payrate_type: "Hourly",
      bill_rate: "30",
      pay_rate: "20",
      payment_method: "SIN direct deposit",
      hst_gst: "13",
      overtime_enabled: true,
      overtime_hours: "40",
      overtime_bill_rate: "45",
      overtime_pay_rate: "30",
      employee_id: "GS000007",
      documents: [{ documentType: "sin" }],
      verification_status: "pending",
      created_by_user_id: "staff-1",
      updated_by_user_id: "staff-1",
    });
    expect(row.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(row.updated_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("the cash deduction is kept for a cash method and is '0' for any other (or none)", () => {
    for (const method of [
      "Cash",
      "e-Transfer",
      "SIN and cash",
      "SIN and e-Transfer",
    ]) {
      expect(
        buildProfileRow({ ...form, paymentMethod: method }, "a", "e", "u")
          .cash_deduction
      ).toBe("10");
    }
    expect(
      buildProfileRow(
        { ...form, paymentMethod: "SIN direct deposit" },
        "a",
        "e",
        "u"
      ).cash_deduction
    ).toBe("0");
    expect(
      buildProfileRow({ ...form, paymentMethod: undefined }, "a", "e", "u")
        .cash_deduction
    ).toBe("0");
  });

  it("the hours cap is read as a number for a hybrid method only, and is null when blank", () => {
    const cap = (paymentMethod: string, sinPayrollHoursCap: unknown) =>
      buildProfileRow(
        { ...form, paymentMethod, sinPayrollHoursCap },
        "a",
        "e",
        "u"
      ).sin_payroll_hours_cap;
    expect(cap("SIN and cash", "40")).toBe(40);
    expect(cap("SIN and e-Transfer", 12.5)).toBe(12.5);
    expect(cap("SIN and cash", 0)).toBe(0);
    expect(cap("SIN and cash", " ")).toBeNull();
    expect(cap("SIN and cash", null)).toBeNull();
    expect(cap("SIN and cash", undefined)).toBeNull();
    expect(cap("Cash", "40")).toBeNull();
  });

  it("an empty billing e-mail and an empty employee number become null, and no documents become an empty list", () => {
    const row = buildProfileRow(
      { ...form, billingEmail: "", employeeId: "", documents: undefined },
      "a",
      "e",
      "u"
    );
    expect(row.billing_email).toBeNull();
    expect(row.employee_id).toBeNull();
    expect(row.documents).toEqual([]);
  });
});

describe("submitProfileActivity", () => {
  const req = (body: any) => ({ body }) as any;
  const res = (locals: any = {}) => ({ locals }) as any;

  it("names the new profile, with the few fields it keeps and whether an account was made", () => {
    const out = submitProfileActivity(
      req({
        firstName: "Sam",
        lastName: "Sinclair",
        email: "s@x",
        mobile: "555",
        licenseNumber: "L1",
        passportNumber: "P1",
        workPreference: "Warehouse",
        extra: "dropped",
      }),
      res({ newProfile: { id: "p1" }, accountCreated: true })
    );
    expect(out).toEqual({
      actionType: "create_jobseeker",
      actionVerb: "created",
      primaryEntityType: "jobseeker",
      primaryEntityId: "p1",
      primaryEntityName: "Sam Sinclair",
      displayMessage: 'Created jobseeker profile for "Sam Sinclair"',
      category: "candidate_management",
      priority: "normal",
      metadata: {
        email: "s@x",
        mobile: "555",
        licenseNumber: "L1",
        passportNumber: "P1",
        workPreference: "Warehouse",
        accountCreated: true,
      },
    });
  });

  it("odd: with nothing stored the id is undefined, no account is false, and missing names print as 'undefined'", () => {
    const out = submitProfileActivity(req({}), res());
    expect(out.primaryEntityId).toBeUndefined();
    expect(out.primaryEntityName).toBe("undefined undefined");
    expect(out.metadata).toMatchObject({ accountCreated: false });
  });
});
