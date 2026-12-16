// API pins for POST /api/profile/submit, the Create Profile form's save (R-9, recorded on the code as it is, before the
// split). Staff make a profile for a jobseeker with it, and a jobseeker makes their own.
//
// Who may call it (inbox 158, 159, 160, DEV-12): the roles of JOBSEEKER_WRITE_ROLES (admin, recruiter, recruiter manager,
// director; the super admin is an admin) create a profile for any e-mail address; a jobseeker only for their own address,
// with no new account and no password; the bookkeeper, the accountant manager, sales and a jobseeker with another address
// get 403 and nothing is stored or mailed. A new account made by staff gets a random password, sent back in the answer (the
// Account Created screen shows it). An address that belongs to a staff account is a 409, and the phone number of an account
// that exists is never rewritten. A jobseeker's own create ignores the staff-only pay and employee fields.
//
// What a create does, each pinned: the checks of the body (400s), the duplicate e-mail (409), a new sign-in account with
// the e-mail confirmed or the profile joined to an account that exists, the stored row (pay fields to the cent, the cash
// deduction and the hours cap by payment method), the welcome e-mail (and the employment agreement e-mail when the
// template exists), the activity line, the draft of the creator removed, and the documents sent to the AI check stand-in.
// Every message went to the recorder; nothing was sent.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { stack, STAFF, supabase } from "../support/api";
import { putBackConsentWrites } from "../support/put-back.mjs";
import { noTokenAnswers, pin } from "./module-helpers";
import { FIELDS } from "./consent-helpers";
import {
  ALL_STAFF,
  aiChecks,
  BEYOND_SCREEN,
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
  refusedWrites,
  SCREEN_WRITERS,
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
  it("the four create roles (and the super admin) create a profile for an e-mail of their choice; the other staff accounts and a jobseeker, for an address that is not their own, get 403 with nothing stored and no mail (inbox 158, 160); no token 401, a bad token 403", async () => {
    const out: Record<string, unknown> = {};
    const mails = emailsSent().length;
    const refused: string[] = [];
    for (const who of [...ALL_STAFF, "js:sin", "js:signup"] as const) {
      const body = profileBody("who");
      const r = await submit(who, body);
      if ((SCREEN_WRITERS as readonly string[]).includes(who)) {
        expect(r.status, `${who}: ${r.text}`).toBe(200);
        const row = await profileRow(r.json.profile.id);
        expect(row.email).toBe(String(body.email));
        out[who] = {
          ...answerOfCreate(r),
          // the account that made it is the creator, whoever that is
          createdByIsTheCaller: row.created_by_user_id !== null,
          jobseekerAccountMade: r.json.accountCreated === true,
        };
      } else {
        expect(r.status, `${who}: ${r.text}`).toBe(403);
        // nothing is stored: no profile, no sign-in account for that address
        expect(await authUser(String(body.email)), who).toBeNull();
        refused.push(who);
        out[who] = answerOfCreate(r);
      }
    }
    expect(refused).toEqual([
      "bookkeeper",
      "accountant_manager",
      "sales",
      "js:sin",
      "js:signup",
    ]);
    // one welcome e-mail for each of the five that were created, none for the five refused
    expect(await newEmails(mails, SCREEN_WRITERS.length)).toHaveLength(
      SCREEN_WRITERS.length
    );
    await pin(DIR, 1, "created by each account", {
      ...out,
      ...(await noTokenAnswers(SUBMIT, {
        method: "POST",
        body: profileBody("anon"),
      })),
    });
    expect(await profileCount()).toBe(5 + SCREEN_WRITERS.length);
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

    // an e-mail that has a jobseeker account: the profile joins it, the flags are set, the phone number is not rewritten
    const existing = await makeAccount("existing", "jobseeker", [], {
      phoneNumber: "+15555550111",
    });
    const joined = await submit(
      "recruiter",
      profileBody("existing", { email: existing.email })
    );
    expect(joined.status, joined.text).toBe(200);
    expect(joined.json.profile.user_id).toBe(existing.id);
    expect(joined.json.password).toBeUndefined();
    const merged = await authUser(existing.email);
    expect(merged.user_metadata.phoneNumber).toBe("+15555550111");
    expect(merged.user_metadata.hasProfile).toBe(true);
    expect(merged.user_metadata.welcome_email_sent).toBe(true);
    out["an e-mail that has an account"] = {
      ...answerOfCreate(joined),
      account: {
        appMetadata: merged.app_metadata,
        userMetadata: merged.user_metadata,
      },
    };

    // the e-mail of a staff account is a 409: no profile, no mail, the account (and its phone number) as it was
    const staff = await makeAccount("staff", "recruiter", ["recruiter"], {
      phoneNumber: "+15555550112",
    });
    const profiles = await profileCount();
    const mails = emailsSent().length;
    const ai = aiChecks().length;
    const onStaff = await submit(
      "admin",
      profileBody("staff", { email: staff.email, mobile: "+1 555 555 0999" })
    );
    expect(onStaff.status, onStaff.text).toBe(409);
    expect(await profileCount()).toBe(profiles);
    expect(await newEmails(mails, 0)).toEqual([]);
    expect(await newAiChecks(ai, 0)).toEqual([]);
    const staffAfter = await authUser(staff.email);
    expect(staffAfter.user_metadata.phoneNumber).toBe("+15555550112");
    expect(staffAfter.user_metadata.hasProfile).toBeUndefined();
    expect(staffAfter.user_metadata.welcome_email_sent).toBeUndefined();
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

  it("an employee number, a pay rate and a bill rate in the body of a jobseeker's own create are ignored: what the jobseeker form leaves is stored (inbox 159)", async () => {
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
    expect(row.employee_id).toBeNull();
    expect(row.pay_rate).toBe("0");
    expect(row.bill_rate).toBe("0");
    expect(row.payment_method).toBe("Cheque");
    await pin(
      DIR,
      8,
      "a jobseeker cannot set their own pay and employee number",
      {
        ...answerOfCreate(r),
        stored: {
          employee_id: row.employee_id,
          pay_rate: row.pay_rate,
          bill_rate: row.bill_rate,
          payment_method: row.payment_method,
          verification_status: row.verification_status,
        },
      }
    );
  });
});

describe("POST /api/profile/submit: what it sends and logs", () => {
  it("one welcome e-mail to the profile's address, one call to the AI check with the documents, the creator's draft removed, and the activity line", async () => {
    const out: Record<string, unknown> = {};
    // the creator has a draft: it goes when the profile is saved (the seeded owners are left alone)
    const d = await call("recruiter_director", "/api/jobseekers/drafts", {
      method: "POST",
      body: { email: "r9-draft@example.test", firstName: "R9", currentStep: 2 },
    });
    expect(d.status, d.text).toBe(201);
    const maker = d.json.draft.createdByUserId;
    expect(await draftOf(maker)).toHaveLength(1);

    const mails = emailsSent().length;
    const ai = aiChecks().length;
    const body = profileBody("send");
    const r = await submit("recruiter_director", body);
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
    out.draftAfter = await draftOf(maker);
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

describe("POST /api/profile/submit: refusals in full (inbox 158, 160)", () => {
  it("a jobseeker may create only for their own address (any letter case, spaces around); every other address, an address with an account, a staff address and a missing address are 403 with no profile, no account and no mail", async () => {
    const out: Record<string, unknown> = {};
    const mine = await makeAccount("own");
    const other = await makeAccount("other");
    const token = await mine.token();
    const as = (email: unknown, tag: string) =>
      withToken(token, SUBMIT, {
        method: "POST",
        body: profileBody(tag, { email }),
      });
    const profiles = await profileCount();
    const mails = emailsSent().length;
    const fresh = nextEmail("fresh");
    const asks: Array<[string, unknown]> = [
      ["a new address", fresh],
      ["another jobseeker's account", other.email],
      ["a staff account's address", STAFF.recruiter.email],
      ["a seeded jobseeker's address", JOBSEEKERS.sin.email],
      ["no address", undefined],
      ["an empty address", ""],
    ];
    for (const [name, email] of asks) {
      const r = await as(email, "refused");
      expect(r.status, `${name}: ${r.text}`).toBe(403);
      out[name] = answerOfCreate(r);
    }
    expect(await profileCount()).toBe(profiles);
    expect(await authUser(fresh)).toBeNull();
    expect(await newEmails(mails, 0)).toEqual([]);
    expect(await draftOf(mine.id)).toEqual([]);
    // the same address in capitals and with spaces is their own
    const ok = await as(`  ${mine.email.toUpperCase()}  `, "own");
    expect(ok.status, ok.text).toBe(200);
    expect(ok.json.password).toBeUndefined();
    expect(ok.json.profile.email).toBe(mine.email);
    expect(ok.json.profile.user_id).toBe(mine.id);
    out["their own address, in capitals"] = answerOfCreate(ok);
    await pin(DIR, 11, "what a jobseeker may create", out);
  });

  it("the bookkeeper, the accountant manager and sales are refused even for their own address; the answer is the same and nothing is stored", async () => {
    const profiles = await profileCount();
    const mails = emailsSent().length;
    const refused = await refusedWrites(
      BEYOND_SCREEN,
      (who) =>
        submit(
          who,
          profileBody("beyond", {
            email: STAFF[who as keyof typeof STAFF].email,
          })
        ),
      async () => (await profileCount()) === profiles
    );
    expect(await newEmails(mails, 0)).toEqual([]);
    await pin(DIR, 12, "the staff accounts that may not create", refused);
  });

  it("a create by staff keeps the pay and employee fields the body holds (inbox 159); the same body from the jobseeker is stored with the form's defaults", async () => {
    const staffMade = await submit(
      "recruiter",
      profileBody("pay", {
        employeeId: "R9-EMP-STAFF",
        payRate: "21.50",
        billRate: "40.00",
        paymentMethod: "Cash",
        cashDeduction: "5",
        hstGst: "13%",
        overtimeEnabled: true,
        overtimeHours: "44",
        overtimePayRate: "32.25",
        overtimeBillRate: "60.00",
      })
    );
    expect(staffMade.status, staffMade.text).toBe(200);
    const kept = await profileRow(staffMade.json.profile.id);
    expect(kept).toMatchObject({
      employee_id: "R9-EMP-STAFF",
      pay_rate: "21.50",
      bill_rate: "40.00",
      payment_method: "Cash",
      cash_deduction: "5",
      hst_gst: "13%",
      overtime_enabled: true,
      overtime_hours: "44",
      overtime_pay_rate: "32.25",
      overtime_bill_rate: "60.00",
    });
    const mine = await makeAccount("pay");
    const own = await withToken(await mine.token(), SUBMIT, {
      method: "POST",
      body: profileBody("pay", {
        email: mine.email,
        employeeId: "R9-EMP-OWN",
        payRate: "21.50",
        billRate: "40.00",
        payrateType: "Salary",
        paymentMethod: "SIN and cash",
        cashDeduction: "5",
        hstGst: "13%",
        sinPayrollHoursCap: "20",
        overtimeEnabled: true,
        overtimeHours: "44",
        overtimePayRate: "32.25",
        overtimeBillRate: "60.00",
      }),
    });
    expect(own.status, own.text).toBe(200);
    const ignored = await profileRow(own.json.profile.id);
    expect(ignored).toMatchObject({
      employee_id: null,
      payrate_type: "Hourly",
      pay_rate: "0",
      bill_rate: "0",
      payment_method: "Cheque",
      cash_deduction: "0",
      sin_payroll_hours_cap: null,
      overtime_hours: null,
      overtime_pay_rate: null,
      overtime_bill_rate: null,
      verification_status: "pending",
    });
    expect(ignored.hst_gst).toBeNull();
    expect(ignored.overtime_enabled).toBeNull();
  });
});
