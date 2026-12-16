// API pins for POST /api/profile/submit, the Create Profile form's save (R-9, recorded on the code as it is, before the
// split). Staff make a profile for a jobseeker with it, and a jobseeker makes their own.
//
// The route has no role check at all: any signed-in account passes, so the bookkeeper, the accountant manager, sales and
// every jobseeker can create a profile (and a sign-in account) for any e-mail address, with any pay and bill rate and
// an employee number (inbox 158, 159 and 160, security). The route also gives a new account a random password and sends it
// back in the answer (the Account Created screen shows it).
//
// What a create does, each pinned: the checks of the body (400s), the duplicate e-mail (409), a new sign-in account with
// the e-mail confirmed or the profile joined to an account that exists, the stored row (pay fields to the cent, the cash
// deduction and the hours cap by payment method), the welcome e-mail (and the employment agreement e-mail when the
// template exists), the activity line, the draft of the creator removed, and the documents sent to the AI check stand-in.
// Every message went to the recorder; nothing was sent.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { stack, supabase } from "../support/api";
import { putBackConsentWrites } from "../support/put-back.mjs";
import { noTokenAnswers, pin } from "./module-helpers";
import { FIELDS } from "./consent-helpers";
import {
  ALL_STAFF,
  aiChecks,
  answerOf,
  authUser,
  call,
  draftOf,
  documentsFor,
  emailsSent,
  jobseekerActivity,
  JOBSEEKERS,
  mailOf,
  makeAccount,
  makeProfile,
  newAiChecks,
  newEmails,
  nextEmail,
  profileBody,
  profileCount,
  profileRow,
  seededSnapshot,
  seededState,
  submit,
  sweepJobseekers,
  withToken,
  type Body,
  type Seeded,
} from "./jobseeker-helpers";

const DIR = "api-profile-submit";
const SUBMIT = "/api/profile/submit";

/** The answer with the one thing that differs between runs, the password, replaced by what it must look like. */
const answerOfCreate = (r: { status: number; json: any; text: string }) => {
  const json = r.json ? { ...r.json } : r.text;
  if (json && typeof json === "object" && "password" in json) {
    expect(String(json.password)).toMatch(/^[A-Za-z0-9]{8}$/);
    json.password = "<8 letters and digits>";
  }
  return { status: r.status, answer: json };
};

/** The row the database holds, without the columns that differ between runs. */
const stored = (row: Record<string, any> | null) => {
  if (!row) return row;
  const { id, user_id, last_activity_at, documents, ...rest } = row;
  return {
    ...rest,
    documents: (documents ?? []).map((d: any) => ({ ...d })),
  };
};

let before: Seeded;
beforeAll(async () => {
  await sweepJobseekers();
  before = await seededSnapshot();
});
// a create by a draft's owner removes the draft and a save changes it: each test starts from the seeded three
afterEach(async () => {
  await sweepJobseekers(before);
});
afterAll(async () => {
  putBackConsentWrites(stack().dbUrl);
  await sweepJobseekers(before);
  await seededState(before, true);
});

describe("POST /api/profile/submit: who may call it", () => {
  it("every staff account and every jobseeker creates a profile for an e-mail of their choice: no role is refused, only no token (401) and a bad token (403)", async () => {
    const out: Record<string, unknown> = {};
    for (const who of [...ALL_STAFF, "js:sin", "js:signup"] as const) {
      const body = profileBody("who");
      const r = await submit(who, body);
      expect(r.status, `${who}: ${r.text}`).toBe(200);
      const row = await profileRow(r.json.profile.id);
      expect(row.email).toBe(String(body.email));
      out[who] = {
        ...answerOfCreate(r),
        // the account that made it is the creator, whoever that is
        createdByIsTheCaller: row.created_by_user_id !== null,
        jobseekerAccountMade: r.json.accountCreated === true,
      };
    }
    for (const who of ["admin", "bookkeeper", "sales", "js:sin"] as const)
      expect((out[who] as any).status).toBe(200);
    await pin(DIR, 1, "created by each account", {
      ...out,
      ...(await noTokenAnswers(SUBMIT, {
        method: "POST",
        body: profileBody("anon"),
      })),
    });
    expect(await profileCount()).toBe(5 + ALL_STAFF.length + 2);
  });

  it("a jobseeker's own profile: the account signs in, makes its own profile for its own e-mail, and the profile belongs to it", async () => {
    const mine = await makeAccount("self");
    const token = await mine.token();
    const body = profileBody("self", { email: mine.email });
    const r = await withToken(token, SUBMIT, { method: "POST", body });
    expect(r.status, r.text).toBe(200);
    const row = await profileRow(r.json.profile.id);
    expect(row.user_id).toBe(mine.id);
    expect(row.created_by_user_id).toBe(mine.id);
    // no new account was made, so no password comes back
    expect(r.json.accountCreated).toBeUndefined();
    expect(r.json.password).toBeUndefined();
    await pin(DIR, 2, "a jobseeker makes their own profile", {
      ...answerOfCreate(r),
      stored: stored(row),
    });
  });
});

describe("POST /api/profile/submit: what the body must hold", () => {
  it("each required field missing, the licence or passport, the documents and the work permit for a SIN that starts with 9", async () => {
    const out: Record<string, unknown> = {};
    const base = profileBody("bad");
    const without = (key: string): Body => {
      const { [key]: _gone, ...rest } = base;
      return rest;
    };
    for (const key of ["firstName", "lastName", "dob", "email", "mobile"])
      out[`no ${key}`] = answerOfCreate(await submit("admin", without(key)));
    out["empty firstName"] = answerOfCreate(
      await submit("admin", { ...base, firstName: "" })
    );
    out["no licence and no passport"] = answerOfCreate(
      await submit("admin", { ...base, licenseNumber: "", passportNumber: "" })
    );
    out["a passport is enough"] = answerOfCreate(
      await submit("admin", {
        ...profileBody("pass"),
        licenseNumber: "",
        passportNumber: "R9PASS1",
      })
    );
    out["no documents"] = answerOfCreate(
      await submit("admin", { ...base, documents: [] })
    );
    out["documents missing"] = answerOfCreate(
      await submit("admin", without("documents"))
    );
    out["no SIN document"] = answerOfCreate(
      await submit("admin", { ...base, documents: [documentsFor()[1]] })
    );
    out["no government id"] = answerOfCreate(
      await submit("admin", { ...base, documents: [documentsFor()[0]] })
    );
    out["a document with no path"] = answerOfCreate(
      await submit("admin", {
        ...base,
        documents: [
          { ...documentsFor()[0], documentPath: "  " },
          documentsFor()[1],
        ],
      })
    );
    out["SIN 9 without a work permit document"] = answerOfCreate(
      await submit("admin", { ...base, sinNumber: "900000011" })
    );
    out["SIN 9 with a work permit document"] = answerOfCreate(
      await submit("admin", {
        ...profileBody("wp"),
        sinNumber: " 900000011",
        sinExpiry: "2027-06-30",
        workPermitUci: "12345678",
        workPermitExpiry: "2027-06-30",
        documents: [
          ...documentsFor(),
          {
            documentType: "work_permit",
            documentPath: "r9-nobody/wp.pdf",
            documentFileName: "wp.pdf",
          },
        ],
      })
    );
    out["body that is not an object"] = answerOfCreate(
      await call("admin", SUBMIT, { method: "POST", body: [] })
    );
    out["an empty body"] = answerOfCreate(
      await call("admin", SUBMIT, { method: "POST", body: {} })
    );
    await pin(DIR, 3, "what the body must hold", out);
  });

  it("the e-mail is the key: a profile that exists is a 409 in any letter case, and an e-mail is stored in lower case and trimmed", async () => {
    const out: Record<string, unknown> = {};
    const first = await makeProfile("admin", "dup");
    out.again = answerOfCreate(
      await submit("admin", profileBody("dup", { email: first.email }))
    );
    out["same in capitals"] = answerOfCreate(
      await submit(
        "admin",
        profileBody("dup", { email: first.email.toUpperCase() })
      )
    );
    out["a seeded e-mail"] = answerOfCreate(
      await submit("admin", profileBody("dup", { email: JOBSEEKERS.sin.email }))
    );
    const mixed = nextEmail("mixed");
    const r = await submit(
      "recruiter",
      profileBody("mixed", { email: `  ${mixed.toUpperCase()}  ` })
    );
    expect(r.status, r.text).toBe(200);
    expect(r.json.profile.email).toBe(mixed);
    out["mixed case and spaces"] = {
      ...answerOfCreate(r),
      storedEmail: r.json.profile.email,
    };
    await pin(DIR, 4, "the e-mail is the key", out);
  });

  it("the form's fields are stored as they are sent, an unknown field and a field the table does not have are ignored", async () => {
    const r = await submit(
      "admin",
      profileBody("keys", {
        firstName: "  Spaced  ",
        shoeSize: "44",
        user_id: "00000000-0000-4000-8000-000000000001",
        verificationStatus: "verified",
        verification_status: "verified",
        rejectionReason: "r9",
        createdByUserId: "00000000-0000-4000-8000-000000000001",
        id: "00000000-0000-4000-8000-0000000000aa",
      })
    );
    expect(r.status, r.text).toBe(200);
    const row = await profileRow(r.json.profile.id);
    expect(row.verification_status).toBe("pending");
    expect(row.id).not.toBe("00000000-0000-4000-8000-0000000000aa");
    await pin(DIR, 5, "fields the form does not send", {
      ...answerOfCreate(r),
      stored: stored(row),
    });
  });
});

describe("POST /api/profile/submit: the sign-in account", () => {
  it("a new e-mail makes an account (confirmed, jobseeker role, a password in the answer); an e-mail that has an account joins the profile to it and sends no password", async () => {
    const out: Record<string, unknown> = {};
    const fresh = await makeProfile("recruiter", "acct");
    const user = await authUser(fresh.email);
    expect(user).not.toBeNull();
    expect(fresh.profile.user_id).toBe(user.id);
    out["new e-mail"] = {
      ...answerOfCreate(fresh.reply),
      account: {
        confirmed: !!user.email_confirmed_at,
        appMetadata: user.app_metadata,
        userMetadata: user.user_metadata,
      },
    };
    // the password it was given signs the new account in; the jobseeker may read their own profile and not Sam's
    const token = await fresh.token();
    const own = await withToken(
      token,
      `/api/jobseekers/profile/${fresh.profile.id}`
    );
    expect(own.status).toBe(200);

    const existing = await makeAccount("existing", "jobseeker");
    const joined = await submit(
      "recruiter",
      profileBody("existing", { email: existing.email })
    );
    expect(joined.status, joined.text).toBe(200);
    expect(joined.json.profile.user_id).toBe(existing.id);
    expect(joined.json.password).toBeUndefined();
    const merged = await authUser(existing.email);
    out["an e-mail that has an account"] = {
      ...answerOfCreate(joined),
      account: {
        appMetadata: merged.app_metadata,
        userMetadata: merged.user_metadata,
      },
    };

    // the e-mail of a staff account: the profile is joined to the staff account as well
    const staff = await makeAccount("staff", "recruiter", ["recruiter"]);
    const onStaff = await submit(
      "admin",
      profileBody("staff", { email: staff.email })
    );
    expect(onStaff.status, onStaff.text).toBe(200);
    expect(onStaff.json.profile.user_id).toBe(staff.id);
    const staffAfter = await authUser(staff.email);
    out["the e-mail of a staff account"] = {
      ...answerOfCreate(onStaff),
      account: {
        appMetadata: staffAfter.app_metadata,
        userMetadata: staffAfter.user_metadata,
      },
    };
    await pin(DIR, 6, "the sign-in account", out);
  });
});

describe("POST /api/profile/submit: the pay fields", () => {
  it("each payment method: the cash deduction and the SIN hours cap are stored by the rule; pay and bill rates are stored as typed, to the cent", async () => {
    const out: Record<string, unknown> = {};
    const methods = [
      ["SIN-Direct Deposit", { cashDeduction: "10", sinPayrollHoursCap: "20" }],
      ["Cash", { cashDeduction: "10", sinPayrollHoursCap: "20" }],
      ["e-Transfer", { cashDeduction: "5.5", sinPayrollHoursCap: "" }],
      ["SIN and cash", { cashDeduction: "10", sinPayrollHoursCap: "20.5" }],
      ["SIN and cash", { cashDeduction: "10", sinPayrollHoursCap: "" }],
      ["SIN and e-Transfer", { cashDeduction: "", sinPayrollHoursCap: 30 }],
      [
        "Corporation-Direct Deposit",
        {
          cashDeduction: "10",
          hstGst: "13%",
          businessNumber: "R9BN",
          corporationName: "R9 Corp",
        },
      ],
      ["Cheque", { cashDeduction: "10", sinPayrollHoursCap: "20" }],
      ["", { cashDeduction: "10", sinPayrollHoursCap: "20" }],
    ] as Array<[string, Body]>;
    let i = 0;
    for (const [method, extra] of methods) {
      const r = await submit(
        "admin",
        profileBody("pay", {
          paymentMethod: method,
          payRate: "20.505",
          billRate: "35.4",
          overtimeEnabled: true,
          overtimeHours: "40",
          overtimePayRate: "30.255",
          overtimeBillRate: "52.5",
          ...extra,
        })
      );
      expect(r.status, `${method}: ${r.text}`).toBe(200);
      const row = await profileRow(r.json.profile.id);
      const {
        cash_deduction,
        sin_payroll_hours_cap,
        hst_gst,
        payment_method,
        pay_rate,
        bill_rate,
        overtime_enabled,
        overtime_hours,
        overtime_pay_rate,
        overtime_bill_rate,
        payrate_type,
      } = row;
      out[`${++i}. ${method || "(none)"} ${JSON.stringify(extra)}`] = {
        status: r.status,
        stored: {
          payment_method,
          payrate_type,
          pay_rate,
          bill_rate,
          cash_deduction,
          sin_payroll_hours_cap,
          hst_gst,
          overtime_enabled,
          overtime_hours,
          overtime_pay_rate,
          overtime_bill_rate,
        },
      };
    }
    out.noPayFieldsAtAll = await (async () => {
      const r = await submit(
        "admin",
        profileBody("nopay", {
          payrateType: undefined,
          billRate: undefined,
          payRate: undefined,
          paymentMethod: undefined,
          hstGst: undefined,
          cashDeduction: undefined,
          sinPayrollHoursCap: undefined,
          overtimeEnabled: undefined,
        })
      );
      expect(r.status, r.text).toBe(200);
      const row = await profileRow(r.json.profile.id);
      return {
        status: r.status,
        stored: {
          payment_method: row.payment_method,
          cash_deduction: row.cash_deduction,
          sin_payroll_hours_cap: row.sin_payroll_hours_cap,
          pay_rate: row.pay_rate,
        },
      };
    })();
    await pin(DIR, 7, "pay fields by payment method", out);
  });

  it("an employee number, a pay rate and a bill rate in the body of a jobseeker's own create are stored (inbox 159)", async () => {
    const mine = await makeAccount("greedy");
    const r = await withToken(await mine.token(), SUBMIT, {
      method: "POST",
      body: profileBody("greedy", {
        email: mine.email,
        employeeId: "R9-EMP-1",
        payRate: "999.99",
        billRate: "1.00",
        paymentMethod: "Cash",
        cashDeduction: "0",
      }),
    });
    expect(r.status, r.text).toBe(200);
    const row = await profileRow(r.json.profile.id);
    await pin(DIR, 8, "a jobseeker sets their own pay and employee number", {
      ...answerOfCreate(r),
      stored: {
        employee_id: row.employee_id,
        pay_rate: row.pay_rate,
        bill_rate: row.bill_rate,
        payment_method: row.payment_method,
        verification_status: row.verification_status,
      },
    });
  });
});

describe("POST /api/profile/submit: what it sends and logs", () => {
  it("one welcome e-mail to the profile's address, one call to the AI check with the documents, the creator's draft removed, and the activity line", async () => {
    const out: Record<string, unknown> = {};
    // the creator has a draft: it goes when the profile is saved (the seeded owners are left alone)
    const d = await call("accountant_manager", "/api/jobseekers/drafts", {
      method: "POST",
      body: { email: "r9-draft@example.test", firstName: "R9", currentStep: 2 },
    });
    expect(d.status, d.text).toBe(201);
    const accountant = d.json.draft.createdByUserId;
    expect(await draftOf(accountant)).toHaveLength(1);

    const mails = emailsSent().length;
    const ai = aiChecks().length;
    const body = profileBody("send");
    const r = await submit("accountant_manager", body);
    expect(r.status, r.text).toBe(200);
    const sent = await newEmails(mails, 1);
    const checks = await newAiChecks(ai, 1);
    out.welcome = sent.map((m) => ({
      ...mailOf(m),
      to: m.to,
      from: m.from,
      attachments: m.attachments,
    }));
    out.aiCheck = checks.map((c) => ({
      kind: c.kind,
      method: c.method,
      path: c.path,
      hasBody: c.bytes > 0,
    }));
    out.draftAfter = await draftOf(accountant);
    expect(out.draftAfter).toEqual([]);
    out.activity = (await jobseekerActivity()).filter(
      (a) => a.action_type === "create_jobseeker"
    );
    await pin(DIR, 9, "what a create sends and logs", out);
  });

  it("a create that is refused sends nothing, logs nothing and calls no check", async () => {
    const mails = emailsSent().length;
    const ai = aiChecks().length;
    const r = await submit("admin", profileBody("nope", { firstName: "" }));
    expect(r.status).toBe(400);
    expect(await newEmails(mails, 0)).toEqual([]);
    expect(await newAiChecks(ai, 0)).toEqual([]);
  });

  it("with the employment agreement template in place the jobseeker gets a second e-mail with the signing link, and a pending consent record is made for the account", async () => {
    const key = stack().serviceKey;
    const t = await supabase("/rest/v1/consent_document_templates", {
      token: key,
      key,
      method: "POST",
      body: {
        template_name: "employmentAgreement",
        template_description: "R9 pin",
        file_name: "employment-agreement.pdf",
        file_path: "originals/autofill-agreement.pdf",
        field_mappings: FIELDS,
        is_active: true,
        created_by: "00000000-0000-4000-8000-000000000002",
      },
    });
    expect(t.status, t.text).toBe(201);
    try {
      const mails = emailsSent().length;
      const r = await submit("recruiter", profileBody("agree"));
      expect(r.status, r.text).toBe(200);
      const sent = await newEmails(mails, 2);
      const records = await supabase(
        `/rest/v1/consent_records?consentable_id=eq.${r.json.profile.user_id}&select=status,consentable_type,is_jobseeker_onboarding`,
        { token: key, key }
      );
      await pin(DIR, 10, "the employment agreement e-mail", {
        mails: sent
          .map((m) => ({ to: m.to, subject: m.subject, from: m.from }))
          .sort((a, b) => (a.subject < b.subject ? -1 : 1)),
        consentRecords: records.json,
      });
    } finally {
      putBackConsentWrites(stack().dbUrl);
    }
  });
});
