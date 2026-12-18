// The pure parts of the jobseekers routes (services/jobseeker.*.ts, moved out of routes/jobseekers.ts by R-9s): the
// helpers, the next employee code, the document rules, the columns an update writes, the document ids, the AI answers,
// the list filters and what the four write routes record in the activity log. Expected values are worked out by hand
// from today's answers, the odd ones included (marked "odd"). A case that changes here changes behaviour: stop and ask.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `jobseeker.helpers.ts` reaches `middleware/auth.ts`, which exits when the Supabase address or key is unset (CI runs the
// unit step with no environment): fake local values, set before it loads (as in candidateAssignmentsAccess.test.ts).
vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
  process.env.SUPABASE_ANON_KEY = "unit-test-fake-key";
});
import {
  canAccessProfile,
  extractLocation,
  formatName,
  generateUUID,
  toCamelCaseRow,
  toCamelKey,
} from "../../src/services/jobseeker.helpers.js";
import { nextEmployeeCode } from "../../src/services/jobseeker.employeeCode.js";
import { getRequiredDocumentValidationError } from "../../src/services/jobseeker.validation.js";
import { buildProfileUpdateData } from "../../src/services/jobseeker.updateData.js";
import {
  mergeAiValidations,
  renewChangedDocumentIds,
} from "../../src/services/jobseeker.documents.js";
import {
  applyDraftFilters,
  applyFilters,
  userMatches,
} from "../../src/services/jobseeker.filters.js";
import {
  activateJobseekerActivity,
  deleteJobseekerActivity,
  statusJobseekerActivity,
  updateJobseekerActivity,
} from "../../src/services/jobseeker.activity.js";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("jobseeker.helpers", () => {
  it("formatName joins the two names, trims, and says Unknown for none", () => {
    expect(
      formatName({ first_name: "Sam", last_name: "Sinclair" } as any)
    ).toBe("Sam Sinclair");
    expect(formatName({ first_name: "Sam", last_name: "" } as any)).toBe("Sam");
    expect(formatName({ first_name: "", last_name: "Sinclair" } as any)).toBe(
      "Sinclair"
    );
    expect(formatName({ first_name: "", last_name: "" } as any)).toBe(
      "Unknown"
    );
    expect(formatName({} as any)).toBe("Unknown");
  });

  it("extractLocation joins city and province, leaves out a missing one, and is undefined for none", () => {
    expect(extractLocation({ city: "Toronto", province: "ON" } as any)).toBe(
      "Toronto, ON"
    );
    expect(extractLocation({ city: "Toronto" } as any)).toBe("Toronto");
    expect(extractLocation({ province: "ON" } as any)).toBe("ON");
    expect(extractLocation({ city: "", province: "" } as any)).toBeUndefined();
  });

  it("toCamelKey and toCamelCaseRow write a column name and a whole row in camel case (the profile read and the own-profile read)", () => {
    expect(toCamelKey("first_name")).toBe("firstName");
    expect(toCamelKey("sin_payroll_hours_cap")).toBe("sinPayrollHoursCap");
    expect(toCamelKey("email")).toBe("email");
    expect(toCamelKey("already_camelCase")).toBe("alreadyCamelCase");
    expect(
      toCamelCaseRow({ id: 1, work_permit_uci: "x", created_at: null })
    ).toEqual({ id: 1, workPermitUci: "x", createdAt: null });
  });

  it("generateUUID makes a version 4 id, a new one each time", () => {
    const a = generateUUID();
    expect(a).toMatch(UUID);
    expect(generateUUID()).not.toBe(a);
  });

  it("canAccessProfile: the admin and every recruiter-type role any profile; a jobseeker only their own", () => {
    const staff = (user_type: string, user_role: string[] = []) => ({
      id: "s1",
      user_metadata: { user_type, user_role },
    });
    expect(canAccessProfile(staff("admin") as any, "other")).toBe(true);
    expect(
      canAccessProfile(
        staff("recruiter", ["recruiter_manager"]) as any,
        "other"
      )
    ).toBe(true);
    expect(canAccessProfile(staff("recruiter", []) as any, null)).toBe(true);
    const jobseeker = {
      id: "u1",
      user_metadata: { user_type: "jobseeker", user_role: [] },
    } as any;
    expect(canAccessProfile(jobseeker, "u1")).toBe(true);
    expect(canAccessProfile(jobseeker, "u2")).toBe(false);
    expect(canAccessProfile(jobseeker, null)).toBe(false);
    expect(canAccessProfile(jobseeker, undefined)).toBe(false);
    expect(
      canAccessProfile(
        { id: "", user_metadata: { user_type: "jobseeker" } } as any,
        ""
      )
    ).toBe(false);
    expect(canAccessProfile(undefined, "u1")).toBe(false);
  });
});

describe("nextEmployeeCode", () => {
  it("starts at GS000001 when there is no code, none usable, or a code that is not GS plus a number", () => {
    expect(nextEmployeeCode(null)).toBe("GS000001");
    expect(nextEmployeeCode([])).toBe("GS000001");
    expect(nextEmployeeCode([{ employee_id: null }])).toBe("GS000001");
    expect(nextEmployeeCode([{ employee_id: "GSabc" }])).toBe("GS000001");
    expect(nextEmployeeCode([{ employee_id: "AB000005" }])).toBe("GS000001");
  });

  it("adds one to the highest code, keeping six digits, and goes past six when it must (odd: nothing stops at 999999)", () => {
    expect(nextEmployeeCode([{ employee_id: "GS000041" }])).toBe("GS000042");
    expect(nextEmployeeCode([{ employee_id: "GS000999" }])).toBe("GS001000");
    expect(nextEmployeeCode([{ employee_id: "GS999999" }])).toBe("GS1000000");
  });

  it("looks only at the first row it is given", () => {
    expect(
      nextEmployeeCode([
        { employee_id: "GS000010" },
        { employee_id: "GS000500" },
      ])
    ).toBe("GS000011");
  });
});

describe("getRequiredDocumentValidationError (the update route and the profile submit route use this one)", () => {
  const d = (
    documentType: string,
    documentPath: string | undefined = "files/a.pdf"
  ) => ({ documentType, documentPath });
  const cases: Array<
    [string, any, string | undefined, boolean, string | null]
  > = [
    ["no documents", undefined, undefined, false, "SIN document is required"],
    ["not a list", "x", undefined, false, "SIN document is required"],
    [
      "a SIN only",
      [d("sin")],
      undefined,
      false,
      "Government ID document is required",
    ],
    [
      "a government id only",
      [d("government_id")],
      undefined,
      false,
      "SIN document is required",
    ],
    ["both", [d("sin"), d("government_id")], undefined, false, null],
    [
      "a blank path does not count",
      [d("sin", "  "), d("government_id")],
      undefined,
      false,
      "SIN document is required",
    ],
    [
      "no path does not count",
      [{ documentType: "sin" }, d("government_id")],
      undefined,
      false,
      "SIN document is required",
    ],
    [
      "a number starting with 9 needs a work permit",
      [d("sin"), d("government_id")],
      "912 345 678",
      false,
      "Work permit document is required for temporary residents",
    ],
    [
      "a space before the 9 still counts",
      [d("sin"), d("government_id")],
      " 912",
      false,
      "Work permit document is required for temporary residents",
    ],
    [
      "with the work permit",
      [d("sin"), d("government_id"), d("work_permit")],
      "912",
      false,
      null,
    ],
    ["another first digit", [d("sin"), d("government_id")], "123", false, null],
    [
      "light rules, none",
      [],
      undefined,
      true,
      "Driver's license or passport document is required",
    ],
    [
      "light rules, a SIN does not do",
      [d("sin")],
      undefined,
      true,
      "Driver's license or passport document is required",
    ],
    [
      "light rules, a driver's licence",
      [d("drivers_license")],
      undefined,
      true,
      null,
    ],
    ["light rules, a passport", [d("passport")], undefined, true, null],
    [
      "light rules, an older government id",
      [d("government_id")],
      undefined,
      true,
      null,
    ],
    [
      "light rules, still a work permit for a 9",
      [d("passport")],
      "9",
      true,
      "Work permit document is required for temporary residents",
    ],
  ];
  it.each(cases)("%s", (_name, documents, sin, light, expected) => {
    expect(getRequiredDocumentValidationError(documents, sin, light)).toBe(
      expected
    );
  });
});

describe("buildProfileUpdateData", () => {
  it("writes nothing for an empty body", () => {
    expect(buildProfileUpdateData({})).toEqual({});
  });

  it("maps the camel-case names to the columns, and leaves out what is empty", () => {
    expect(
      buildProfileUpdateData({
        firstName: "Sam",
        lastName: "Sinclair",
        dob: "1990-02-03",
        email: "sam@example.test",
        mobile: "+15550100",
        street: "1 Main St",
        city: "Toronto",
        province: "ON",
        postalCode: "M1M1M1",
        workPreference: "Warehouse",
        bio: "",
        licenseType: "G",
        manualDriving: "Yes",
        availability: "Full-Time",
        payrateType: "Hourly",
        billRate: "30",
        payRate: "20",
        hstGst: "13",
        employeeId: "GS000007",
        unknownField: "dropped",
      })
    ).toEqual({
      first_name: "Sam",
      last_name: "Sinclair",
      dob: "1990-02-03",
      email: "sam@example.test",
      mobile: "+15550100",
      street: "1 Main St",
      city: "Toronto",
      province: "ON",
      postal_code: "M1M1M1",
      work_preference: "Warehouse",
      license_type: "G",
      manual_driving: "Yes",
      availability: "Full-Time",
      payrate_type: "Hourly",
      bill_rate: "30",
      pay_rate: "20",
      hst_gst: "13",
      employee_id: "GS000007",
    });
  });

  it("keeps a false flag and an empty billing e-mail (which becomes null), and the documents", () => {
    const documents = [{ documentType: "sin" }];
    expect(
      buildProfileUpdateData({
        weekendAvailability: false,
        overtimeEnabled: false,
        billingEmail: "",
        documents,
      })
    ).toEqual({
      weekend_availability: false,
      overtime_enabled: false,
      billing_email: null,
      documents,
    });
    expect(buildProfileUpdateData({ billingEmail: "b@example.test" })).toEqual({
      billing_email: "b@example.test",
    });
  });

  it("overtime values are written when given", () => {
    expect(
      buildProfileUpdateData({
        overtimeHours: "40",
        overtimeBillRate: "45",
        overtimePayRate: "30",
      })
    ).toEqual({
      overtime_hours: "40",
      overtime_bill_rate: "45",
      overtime_pay_rate: "30",
    });
  });

  it("a cash method keeps the deduction given, any other method sets it to 0, and only a hybrid method keeps the hours cap", () => {
    expect(
      buildProfileUpdateData({ paymentMethod: "Cash", cashDeduction: "10" })
    ).toEqual({
      payment_method: "Cash",
      cash_deduction: "10",
      sin_payroll_hours_cap: null,
    });
    expect(
      buildProfileUpdateData({
        paymentMethod: "SIN direct deposit",
        cashDeduction: "10",
        sinPayrollHoursCap: "40",
      })
    ).toEqual({
      payment_method: "SIN direct deposit",
      cash_deduction: "0",
      sin_payroll_hours_cap: null,
    });
    expect(
      buildProfileUpdateData({
        paymentMethod: "SIN and cash",
        cashDeduction: "5",
        sinPayrollHoursCap: "40",
      })
    ).toEqual({
      payment_method: "SIN and cash",
      cash_deduction: "5",
      sin_payroll_hours_cap: 40,
    });
    expect(
      buildProfileUpdateData({
        paymentMethod: "SIN and e-Transfer",
        sinPayrollHoursCap: 12.5,
      })
    ).toEqual({
      payment_method: "SIN and e-Transfer",
      sin_payroll_hours_cap: 12.5,
    });
    // a hybrid method with a blank cap leaves the cap alone; a cap of 0 is written
    expect(
      buildProfileUpdateData({
        paymentMethod: "SIN and cash",
        cashDeduction: "5",
        sinPayrollHoursCap: " ",
      })
    ).toEqual({
      payment_method: "SIN and cash",
      cash_deduction: "5",
    });
    expect(
      buildProfileUpdateData({
        paymentMethod: "SIN and cash",
        cashDeduction: "5",
        sinPayrollHoursCap: 0,
      })
    ).toEqual({
      payment_method: "SIN and cash",
      cash_deduction: "5",
      sin_payroll_hours_cap: 0,
    });
  });

  it("with no payment method the hours cap is cleared by '' or null and parsed otherwise", () => {
    expect(buildProfileUpdateData({ sinPayrollHoursCap: "" })).toEqual({
      sin_payroll_hours_cap: null,
    });
    expect(buildProfileUpdateData({ sinPayrollHoursCap: null })).toEqual({
      sin_payroll_hours_cap: null,
    });
    expect(buildProfileUpdateData({ sinPayrollHoursCap: "12.5" })).toEqual({
      sin_payroll_hours_cap: 12.5,
    });
  });
});

describe("renewChangedDocumentIds", () => {
  let log: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    log = vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  const stored = [
    {
      id: "a",
      documentType: "sin",
      documentTitle: "SIN",
      documentPath: "p/a.pdf",
      documentFileName: "a.pdf",
      documentNotes: "n",
    },
  ];

  it("keeps the id of a document whose metadata is unchanged, and of one it does not know", () => {
    const out = renewChangedDocumentIds(
      [
        { ...stored[0], aiValidation: { x: 1 } },
        { id: "zzz", documentType: "passport" },
        { documentType: "work_permit" },
      ],
      stored as any
    );
    expect(out.map((x) => x.id)).toEqual(["a", "zzz", undefined]);
    expect(out[0].aiValidation).toEqual({ x: 1 });
  });

  it("gives a new id when the path, type, title, file name or notes changed, and keeps the rest of the document", () => {
    for (const change of [
      { documentPath: "p/b.pdf" },
      { documentType: "passport" },
      { documentTitle: "Other" },
      { documentFileName: "b.pdf" },
      { documentNotes: "changed" },
    ]) {
      const [out] = renewChangedDocumentIds(
        [{ ...stored[0], ...change }],
        stored as any
      );
      expect(out.id).toMatch(UUID);
      expect(out.id).not.toBe("a");
      expect(out).toMatchObject(change);
    }
  });

  it("odd: a note added to a document that had none counts as a change", () => {
    const [out] = renewChangedDocumentIds(
      [{ ...stored[0], documentNotes: undefined }],
      stored as any
    );
    expect(out.id).not.toBe("a");
  });
});

describe("mergeAiValidations", () => {
  it("puts the current answer and its status on the documents that have one, and leaves the others as they are", () => {
    const docs = [
      { id: "a", documentType: "sin", aiValidation: null },
      { id: "b", documentType: "passport", aiValidation: null },
      { id: "c", documentType: "other", aiValidation: null },
      { documentType: "no-id", aiValidation: null },
    ];
    const rows = [
      {
        document_id: "a",
        ai_response: { check_status: "checked", is_tampered: false },
        document_status: "active",
      },
      {
        document_id: "b",
        ai_response: { check_status: "checked" },
        document_status: "inactive",
      },
      { document_id: "c", ai_response: null, document_status: null },
    ];
    const out = mergeAiValidations(docs, rows);
    expect(out[0].aiValidation).toEqual({
      check_status: "checked",
      is_tampered: false,
      document_status: "active",
    });
    expect(out[1].aiValidation).toBeNull(); // an inactive row never stands in for the answer
    expect(out[2].aiValidation).toEqual({ document_status: null });
    expect(out[3]).toEqual(docs[3]);
  });

  it("gives back the documents unchanged when there are no rows", () => {
    const docs = [{ id: "a", aiValidation: null }];
    expect(mergeAiValidations(docs, [])).toEqual(docs);
  });
});

// A query that writes down each call and answers itself, so the filters can be read as a list of calls.
const recorder = () => {
  const calls: Array<[string, ...unknown[]]> = [];
  const q: any = new Proxy(
    {},
    {
      get:
        (_t, name: string) =>
        (...args: unknown[]) => {
          calls.push([name, ...args]);
          return q;
        },
    }
  );
  return { q, calls };
};
const none = {
  search: "",
  nameFilter: "",
  emailFilter: "",
  phoneFilter: "",
  locationFilter: "",
  experienceFilter: "",
  statusFilter: "",
  employeeIdFilter: "",
  creatorFilter: "",
  updaterFilter: "",
  dateFilter: "",
  createdDateFilter: "",
  sinNumberFilter: "",
  sinExpiryFilter: "",
  workPermitUciFilter: "",
  workPermitExpiryFilter: "",
  sinExpiryStatusFilter: "",
  workPermitExpiryStatusFilter: "",
};

describe("applyFilters (the jobseeker list)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-17T15:00:00Z")); // 17 November in Toronto
  });
  afterEach(() => vi.useRealTimers());

  it("does nothing with no filter, with 'all', or with only the filters the list ignores (creator, updater)", () => {
    const { q, calls } = recorder();
    expect(
      applyFilters(q, {
        ...none,
        statusFilter: "all",
        experienceFilter: "all",
        sinExpiryStatusFilter: "all",
        workPermitExpiryStatusFilter: "all",
        creatorFilter: "x",
        updaterFilter: "y",
        search: "   ",
      })
    ).toBe(q);
    expect(calls).toEqual([]);
  });

  it("search and the name filter use one OR over the columns, the other text filters an ilike each", () => {
    const { q, calls } = recorder();
    applyFilters(q, {
      ...none,
      search: " sam ",
      nameFilter: "sin",
      emailFilter: "@x",
      phoneFilter: "555",
      locationFilter: "tor",
      experienceFilter: "5",
      employeeIdFilter: "GS0",
    });
    expect(calls).toEqual([
      [
        "or",
        "verification_status.ilike.%sam%,first_name.ilike.%sam%,last_name.ilike.%sam%,email.ilike.%sam%,mobile.ilike.%sam%,experience.ilike.%sam%,employee_id.ilike.%sam%,city.ilike.%sam%,province.ilike.%sam%",
      ],
      ["or", "first_name.ilike.%sin%,last_name.ilike.%sin%"],
      ["ilike", "email", "%@x%"],
      ["ilike", "mobile", "%555%"],
      ["or", "city.ilike.%tor%,province.ilike.%tor%"],
      ["ilike", "experience", "%5%"],
      ["ilike", "employee_id", "%GS0%"],
    ]);
  });

  it("the status, SIN and work permit text filters", () => {
    const { q, calls } = recorder();
    applyFilters(q, {
      ...none,
      statusFilter: "verified",
      sinNumberFilter: " 123 ",
      sinExpiryFilter: " 2027-01-01 ",
      workPermitUciFilter: "99",
      workPermitExpiryFilter: "2027-02-02",
    });
    expect(calls).toEqual([
      ["eq", "verification_status", "verified"],
      ["ilike", "sin_number", "%123%"],
      ["eq", "sin_expiry", "2027-01-01"],
      ["ilike", "work_permit_uci", "%99%"],
      ["eq", "work_permit_expiry", "2027-02-02"],
    ]);
  });

  it("the date filters take one day: from the given date to the next", () => {
    const { q, calls } = recorder();
    applyFilters(q, {
      ...none,
      dateFilter: "2026-11-20",
      createdDateFilter: "2026-10-01",
    });
    expect(calls.map((c) => [c[0], c[1]])).toEqual([
      ["gte", "updated_at"],
      ["lt", "updated_at"],
      ["gte", "created_at"],
      ["lt", "created_at"],
    ]);
    expect(calls[0][2]).toBe(new Date("2026-11-20").toISOString());
    const span =
      Date.parse(calls[1][2] as string) - Date.parse(calls[0][2] as string);
    expect(span).toBeGreaterThanOrEqual(23 * 3600e3);
    expect(span).toBeLessThanOrEqual(25 * 3600e3);
  });

  it.each([
    ["expired", [["lt", "sin_expiry", "2026-11-17"]]],
    [
      "expiring-30",
      [
        ["gte", "sin_expiry", "2026-11-17"],
        ["lte", "sin_expiry", "2026-12-17"],
      ],
    ],
    [
      "expiring-60",
      [
        ["gte", "sin_expiry", "2026-11-17"],
        ["lte", "sin_expiry", "2027-01-16"],
      ],
    ],
    [
      "expiring-90",
      [
        ["gte", "sin_expiry", "2026-11-17"],
        ["lte", "sin_expiry", "2027-02-15"],
      ],
    ],
    ["expiring-after-90", [["gt", "sin_expiry", "2027-02-15"]]],
    ["something-else", []],
  ])(
    "the SIN expiry status %s (today on the fixed clock is 2026-11-17)",
    (status, expected) => {
      const { q, calls } = recorder();
      applyFilters(q, { ...none, sinExpiryStatusFilter: status });
      expect(calls).toEqual(expected);
    }
  );

  it("the work permit expiry status works on its own column in the same way", () => {
    const { q, calls } = recorder();
    applyFilters(q, { ...none, workPermitExpiryStatusFilter: "expiring-30" });
    expect(calls).toEqual([
      ["gte", "work_permit_expiry", "2026-11-17"],
      ["lte", "work_permit_expiry", "2026-12-17"],
    ]);
  });
});

describe("applyDraftFilters (the drafts list)", () => {
  const f = {
    search: "",
    emailFilter: "",
    dateFilter: "",
    createdDateFilter: "",
  };
  it("does nothing with no filter", () => {
    const { q, calls } = recorder();
    expect(applyDraftFilters(q, f)).toBe(q);
    expect(calls).toEqual([]);
  });
  it("the search box looks in the e-mail only (odd: the search term is not trimmed again), and the e-mail filter is an ilike", () => {
    const { q, calls } = recorder();
    applyDraftFilters(q, { ...f, search: "a@b", emailFilter: "c@d" });
    expect(calls).toEqual([
      ["or", "email.ilike.%a@b%"],
      ["ilike", "email", "%c@d%"],
    ]);
  });
  it("the two date filters take one day each", () => {
    const { q, calls } = recorder();
    applyDraftFilters(q, {
      ...f,
      dateFilter: "2026-11-20",
      createdDateFilter: "2026-10-01",
    });
    expect(calls.map((c) => [c[0], c[1]])).toEqual([
      ["gte", "updated_at"],
      ["lt", "updated_at"],
      ["gte", "created_at"],
      ["lt", "created_at"],
    ]);
  });
});

describe("userMatches (the drafts list's creator and updater boxes)", () => {
  const person = { name: "Test Recruiter", email: "recruiter@example.test" };
  it("finds the text in the name or the e-mail, in any capitals", () => {
    expect(userMatches(person, "recruiter")).toBe(true);
    expect(userMatches(person, "TEST REC")).toBe(true);
    expect(userMatches(person, "example.test")).toBe(true);
    expect(userMatches(person, "director")).toBe(false);
  });
  it("a person that could not be read matches nothing", () => {
    expect(userMatches(null, "a")).toBe(false);
    expect(userMatches(undefined, "a")).toBe(false);
    expect(userMatches({ name: "", email: undefined }, "a")).toBe(false);
  });
});

const req = (parts: { body?: any; params?: any } = {}) =>
  ({ body: {}, params: {}, ...parts }) as any;
const res = (locals: Record<string, any> = {}) => ({ locals }) as any;

describe("activateJobseekerActivity", () => {
  it("names the profile by its names, else its e-mail, else Unknown", () => {
    const base = {
      actionType: "verify_jobseeker",
      actionVerb: "marked as active",
      primaryEntityType: "jobseeker",
      primaryEntityId: "p1",
      category: "candidate_management",
      priority: "normal",
      status: "completed",
    };
    expect(
      activateJobseekerActivity(
        req({ params: { id: "p1" } }),
        res({
          currentProfile: {
            first_name: "Sam",
            last_name: "Sinclair",
            email: "s@x",
          },
        })
      )
    ).toEqual({
      ...base,
      primaryEntityName: "Sam Sinclair",
      displayMessage: "Marked jobseeker profile for Sam Sinclair as active",
      metadata: { profileId: "p1", email: "s@x" },
    });
    expect(
      activateJobseekerActivity(
        req({ params: { id: "p1" } }),
        res({ currentProfile: { email: "s@x" } })
      ).primaryEntityName
    ).toBe("s@x");
    expect(
      activateJobseekerActivity(req({ params: { id: "p1" } }), res())
        .primaryEntityName
    ).toBe("Unknown");
  });
});

describe("statusJobseekerActivity", () => {
  const profile = {
    first_name: "Sam",
    last_name: "Sinclair",
    email: "s@x",
    verification_status: "pending",
  };
  const run = (body: any, updated: any = {}) =>
    statusJobseekerActivity(
      req({ params: { id: "p1" }, body }),
      res({ currentProfile: profile, updatedProfile: updated })
    );

  it("verified: the employee code it assigned, if any", () => {
    expect(run({ status: "verified" }, { employee_id: "GS000007" })).toEqual({
      actionType: "verify_jobseeker",
      actionVerb: "verified",
      primaryEntityType: "jobseeker",
      primaryEntityId: "p1",
      primaryEntityName: "Sam Sinclair",
      displayMessage:
        "Verified jobseeker profile for Sam Sinclair and assigned employee code GS000007",
      category: "candidate_management",
      priority: "normal",
      status: "completed",
      metadata: {
        profileId: "p1",
        oldStatus: "pending",
        newStatus: "verified",
        rejectionReason: null,
        employeeCodeAssigned: "GS000007",
        email: "s@x",
      },
    });
    expect(run({ status: "verified" }).displayMessage).toBe(
      "Verified jobseeker profile for Sam Sinclair"
    );
  });

  it("rejected: high priority, with the reason", () => {
    const out = run({ status: "rejected", rejectionReason: "blurry scan" });
    expect(out).toMatchObject({
      actionType: "reject_jobseeker",
      actionVerb: "rejected",
      priority: "high",
    });
    expect(out.displayMessage).toBe(
      "Rejected jobseeker profile for Sam Sinclair with reason: blurry scan"
    );
    expect(out.metadata).toMatchObject({
      newStatus: "rejected",
      rejectionReason: "blurry scan",
      employeeCodeAssigned: null,
    });
  });

  it("pending, and odd: any other status is logged as pending 'updated'", () => {
    expect(run({ status: "pending" })).toMatchObject({
      actionType: "pending_jobseeker",
      actionVerb: "set to pending",
      displayMessage: "Set to pending jobseeker profile for Sam Sinclair",
    });
    expect(run({ status: "weird" })).toMatchObject({
      actionType: "pending_jobseeker",
      actionVerb: "updated",
      displayMessage: "Updated jobseeker profile for Sam Sinclair",
    });
  });
});

describe("updateJobseekerActivity", () => {
  it("names the profile from what the route stored, else from the body, else the e-mail, else Unknown", () => {
    const body = {
      firstName: "Bo",
      lastName: "Body",
      email: "b@x",
      documents: [{}],
      city: "Ottawa",
    };
    const out = updateJobseekerActivity(
      req({ params: { id: "p1" }, body }),
      res({
        updatedProfile: {
          first_name: "Sam",
          last_name: "Sinclair",
          email: "s@x",
        },
      })
    );
    expect(out).toEqual({
      actionType: "update_jobseeker",
      actionVerb: "updated",
      primaryEntityType: "jobseeker",
      primaryEntityId: "p1",
      primaryEntityName: "Sam Sinclair",
      displayMessage: "Updated jobseeker profile for Sam Sinclair",
      category: "candidate_management",
      priority: "normal",
      status: "completed",
      metadata: {
        profileId: "p1",
        updatedFields: ["firstName", "lastName", "email", "city"],
        hasDocuments: true,
        email: "s@x",
      },
    });
    expect(
      updateJobseekerActivity(req({ params: { id: "p1" }, body }), res())
        .primaryEntityName
    ).toBe("Bo Body");
    expect(
      updateJobseekerActivity(
        req({ params: { id: "p1" }, body: { email: "b@x", documents: [] } }),
        res()
      ).primaryEntityName
    ).toBe("b@x");
    expect(
      updateJobseekerActivity(req({ params: { id: "p1" }, body: {} }), res())
        .primaryEntityName
    ).toBe("Unknown");
    expect(
      updateJobseekerActivity(
        req({ params: { id: "p1" }, body: { documents: [] } }),
        res()
      ).metadata
    ).toMatchObject({ hasDocuments: false });
  });
});

describe("deleteJobseekerActivity", () => {
  it("names the deleted profile and keeps five values of it", () => {
    const out = deleteJobseekerActivity(
      req({ params: { id: "p1" } }),
      res({
        jobseekerProfile: {
          first_name: "Sam",
          last_name: "Sinclair",
          email: "s@x",
          phone_number: "555",
          status: "verified",
        },
      })
    );
    expect(out).toEqual({
      actionType: "delete_jobseeker",
      actionVerb: "deleted",
      primaryEntityType: "jobseeker",
      primaryEntityId: "p1",
      primaryEntityName: "Sam Sinclair",
      displayMessage: "Deleted jobseeker profile for Sam Sinclair",
      category: "candidate_management",
      priority: "normal",
      status: "completed",
      metadata: {
        profileId: "p1",
        deletedProfile: {
          firstName: "Sam",
          lastName: "Sinclair",
          email: "s@x",
          phoneNumber: "555",
          status: "verified",
        },
      },
    });
  });

  it("falls back to the e-mail, and to the id when the profile was not found", () => {
    expect(
      deleteJobseekerActivity(
        req({ params: { id: "p1" } }),
        res({ jobseekerProfile: { email: "s@x" } })
      ).primaryEntityName
    ).toBe("s@x");
    const none = deleteJobseekerActivity(req({ params: { id: "p1" } }), res());
    expect(none.primaryEntityName).toBe("Jobseeker p1");
    expect(none.displayMessage).toBe("Deleted jobseeker profile p1");
    expect(none.metadata).toEqual({ profileId: "p1", deletedProfile: null });
  });
});
