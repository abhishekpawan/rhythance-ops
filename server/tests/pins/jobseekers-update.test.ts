// API pins for PUT /api/jobseekers/profile/:id/update, the Edit Profile save (R-9, recorded on the code as it is, before
// the split).
//
// JOBSEEKER_WRITE_ROLES (inbox 158, DEV-12): admin, recruiter, recruiter manager and director (the super admin is an admin)
// change any profile; the bookkeeper, the accountant manager and sales are refused before the profile is looked up. The
// handler reads the profile first for a jobseeker (an id nobody has is a 404), then lets in only the profile's owner. The owner
// may change their own profile but not the fields no screen gives them: the employee number, the pay and bill rates, the
// payment method, the cash deduction, the HST/GST, the SIN hours cap and the overtime fields are ignored for them and
// stored for staff (inbox 159). `verification_status`, `user_id`, the creator fields and `id` are not read from the body.
// A rejected profile that is saved goes back to pending; so does a verified one when its own jobseeker saves it, in the
// same update (inbox 167). A staff edit never changes the status.
//
// Writes only on profiles this file makes (e-mail "r9-"); the seeded profiles are asked about (403) and never written.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  aiChecks,
  answerOf,
  answerOfRun,
  BEYOND_SCREEN,
  call,
  documentsFor,
  jobseekerActivity,
  JOBSEEKERS,
  makeProfile,
  newAiChecks,
  NO_SUCH_ID,
  nextEmail,
  patch,
  profileRow,
  PROFILES,
  refusedWrites,
  SCREEN_WRITERS,
  seededSnapshot,
  seededState,
  sweepJobseekers,
  withToken,
  type Body,
  type Seeded,
} from "./jobseeker-helpers";

const DIR = "api-jobseekers-update";
const upd = (id: string) => `/api/jobseekers/profile/${id}/update`;
const put = (who: Parameters<typeof call>[0], id: string, body: unknown) =>
  call(who, upd(id), { method: "PUT", body });

/** The stored row without what differs between runs. */
const stored = (row: Record<string, any> | null) => {
  if (!row) return row;
  const { id, user_id, last_activity_at, ...rest } = row;
  return rest;
};

let before: Seeded;
beforeAll(async () => {
  await sweepJobseekers();
  before = await seededSnapshot();
});
afterAll(async () => {
  await sweepJobseekers(before);
  await seededState(before, true);
});

describe("PUT /api/jobseekers/profile/:id/update: who may change a profile", () => {
  it("the four roles (and the super admin) change a profile they did not make, the answer is the same for each; the bookkeeper, the accountant manager and sales are refused and nothing changes", async () => {
    const out: Record<string, unknown> = {};
    for (const role of SCREEN_WRITERS) {
      const made = await makeProfile("admin", "who");
      const r = await put(role, made.profile.id, {
        city: "Ottawa",
        province: "ON",
      });
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      expect((await profileRow(made.profile.id)).city).toBe("Ottawa");
      out[role] = answerOfRun(r);
    }
    const same = (r: string) =>
      JSON.stringify((out[r] as any).answer.profile, (k, v) =>
        ["id", "user_id", "email", "last_name"].includes(k)
          ? "<x>"
          : // a stamp on a whole second has no fraction, which settle() does not mask
            typeof v === "string" &&
              /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(
                v
              )
            ? "<stamp>"
            : v
      );
    for (const role of SCREEN_WRITERS)
      expect(same(role), role).toEqual(same("admin"));
    const target = await makeProfile("admin", "refusedstaff");
    const refused = await refusedWrites(
      BEYOND_SCREEN,
      (who) => put(who, target.profile.id, { city: "Ottawa" }),
      async () => (await profileRow(target.profile.id)).city === "Toronto"
    );
    await pin(DIR, 1, "changed by each staff account", {
      roles: [...SCREEN_WRITERS],
      admin: out.admin,
      refused,
    });
  });

  it("a jobseeker changes their own profile and is refused on another's: seeded profiles are not written, nothing changes", async () => {
    const mine = await makeProfile("admin", "own");
    const other = await makeProfile("admin", "other");
    const own = await withToken(await mine.token(), upd(mine.profile.id), {
      method: "PUT",
      body: { city: "Hamilton" },
    });
    expect(own.status, own.text).toBe(200);
    expect((await profileRow(mine.profile.id)).city).toBe("Hamilton");
    const out: Record<string, unknown> = { own: answerOfRun(own) };
    const refused = await withToken(await mine.token(), upd(other.profile.id), {
      method: "PUT",
      body: { city: "Elsewhere" },
    });
    expect(refused.status).toBe(403);
    expect((await profileRow(other.profile.id)).city).toBe("Toronto");
    out["another made profile"] = answerOf(refused);
    // the seeded ones: refused before anything is written
    out["Sam on Casey's"] = answerOf(
      await put("js:sin", PROFILES.cash, { city: "Elsewhere" })
    );
    out["signed-up jobseeker with no profile on Sam's"] = answerOf(
      await put("js:signup", PROFILES.sin, { city: "Elsewhere" })
    );
    expect((out["Sam on Casey's"] as any).status).toBe(403);
    await seededState(before);
    out.refusedStaff = await refusedWrites(
      ["js:cash", "js:hybrid"],
      (who) => put(who, mine.profile.id, { city: "Elsewhere" }),
      async () => (await profileRow(mine.profile.id)).city === "Hamilton"
    );
    await pin(DIR, 2, "a jobseeker's own and another's", {
      ...out,
      ...(await noTokenAnswers(upd(mine.profile.id), {
        method: "PUT",
        body: { city: "x" },
      })),
    });
  });

  it("an id nobody has is a 404 for everyone (before the owner check); something that is not an id is a 500", async () => {
    const out: Record<string, unknown> = {};
    for (const who of ["admin", "bookkeeper", "js:sin"] as const) {
      out[`${who} unknown id`] = answerOf(
        await put(who, NO_SUCH_ID, { city: "x" })
      );
      out[`${who} not an id`] = answerOf(
        await put(who, "not-an-id", { city: "x" })
      );
    }
    await pin(DIR, 3, "unknown ids", out);
  });
});

describe("PUT /api/jobseekers/profile/:id/update: what a jobseeker can write on their own profile", () => {
  it("pay, bill, employee number and the rest of the pay fields are ignored when the owner sends them and stored when staff send them; the status, the owner and the creator are not read (inbox 159)", async () => {
    const made = await makeProfile("admin", "greed", {
      employeeId: "R9-E-1",
      payRate: "20.00",
      billRate: "35.00",
    });
    const token = await made.token();
    const before1 = stored(await profileRow(made.profile.id));
    const greedy = {
      employeeId: "R9-E-2",
      payRate: "99.99",
      billRate: "1.01",
      payrateType: "Monthly",
      paymentMethod: "SIN and cash",
      cashDeduction: "50",
      hstGst: "13%",
      sinPayrollHoursCap: "12.5",
      overtimeEnabled: true,
      overtimeHours: "8",
      overtimeBillRate: "2",
      overtimePayRate: "3",
      verificationStatus: "verified",
      verification_status: "verified",
      userId: "00000000-0000-4000-8000-000000000001",
      user_id: "00000000-0000-4000-8000-000000000001",
      createdByUserId: "00000000-0000-4000-8000-000000000001",
      created_by_user_id: "00000000-0000-4000-8000-000000000001",
      id: "00000000-0000-4000-8000-0000000000aa",
    };
    const changedSince = async (was: unknown) =>
      Object.fromEntries(
        Object.entries(stored(await profileRow(made.profile.id))!).filter(
          ([k, v]) =>
            k !== "updated_at" &&
            JSON.stringify(v) !== JSON.stringify((was as any)[k])
        )
      );
    // the owner: the staff-only fields are ignored, nothing else was sent, so nothing is stored
    const r = await withToken(token, upd(made.profile.id), {
      method: "PUT",
      body: { ...greedy, city: "Hamilton" },
    });
    expect(r.status, r.text).toBe(200);
    const ownerChanged = await changedSince(before1);
    expect(Object.keys(ownerChanged)).toEqual(["city"]);
    // the activity line names only the fields that were read
    const ownerLine = (await jobseekerActivity())
      .filter((a) => a.action_type === "update_jobseeker")
      .slice(-1)[0];
    expect(ownerLine.metadata.updatedFields).not.toContain("payRate");
    expect(ownerLine.metadata.updatedFields).toContain("city");
    // staff in the write roles: the same body is stored
    const before2 = stored(await profileRow(made.profile.id));
    const byStaff = await put("recruiter", made.profile.id, greedy);
    expect(byStaff.status, byStaff.text).toBe(200);
    await pin(DIR, 4, "a jobseeker cannot write their own pay fields", {
      ownerAnswer: answerOfRun(r),
      ownerChangedColumns: ownerChanged,
      ownerActivityFields: ownerLine.metadata.updatedFields,
      staffAnswer: answerOfRun(byStaff),
      staffChangedColumns: await changedSince(before2),
    });
  });

  it("a payment method that does not use the cash deduction sets it to 0 and clears the hours cap; a hybrid one keeps the cap; the cap alone is read as a number", async () => {
    const out: Record<string, unknown> = {};
    const made = await makeProfile("admin", "method");
    const asked: Array<[string, Body]> = [
      ["Cash with 10", { paymentMethod: "Cash", cashDeduction: "10" }],
      [
        "e-Transfer with 4.5",
        { paymentMethod: "e-Transfer", cashDeduction: "4.5" },
      ],
      [
        "SIN and cash, cap 20",
        {
          paymentMethod: "SIN and cash",
          cashDeduction: "10",
          sinPayrollHoursCap: "20",
        },
      ],
      ["SIN and cash, no cap sent", { paymentMethod: "SIN and cash" }],
      [
        "SIN and e-Transfer, cap 30.25",
        { paymentMethod: "SIN and e-Transfer", sinPayrollHoursCap: "30.25" },
      ],
      [
        "SIN-Direct Deposit",
        {
          paymentMethod: "SIN-Direct Deposit",
          cashDeduction: "10",
          sinPayrollHoursCap: "20",
        },
      ],
      [
        "Corporation, HST",
        { paymentMethod: "Corporation-Direct Deposit", hstGst: "13%" },
      ],
      ["only a cap, 8", { sinPayrollHoursCap: "8" }],
      ["only a cap, empty", { sinPayrollHoursCap: "" }],
      ["only a cap, null", { sinPayrollHoursCap: null }],
      ["only a cap, text", { sinPayrollHoursCap: "many" }],
    ];
    let i = 0;
    for (const [name, body] of asked) {
      const r = await put("admin", made.profile.id, body);
      const row = await profileRow(made.profile.id);
      out[`${++i}. ${name}`] = {
        status: r.status,
        stored: {
          payment_method: row.payment_method,
          cash_deduction: row.cash_deduction,
          sin_payroll_hours_cap: row.sin_payroll_hours_cap,
          hst_gst: row.hst_gst,
        },
        ...(r.status === 200 ? {} : { answer: r.json }),
      };
    }
    await pin(DIR, 5, "the payment method rules", out);
  });

  it("what an empty value does: a text left empty is not written, so a field cannot be cleared except the billing e-mail, which becomes null", async () => {
    const made = await makeProfile("admin", "empty", {
      billingEmail: "billing@example.test",
    });
    const r = await put("admin", made.profile.id, {
      city: "",
      street: "",
      bio: "",
      firstName: "",
      billingEmail: "",
      weekendAvailability: false,
      overtimeEnabled: false,
    });
    expect(r.status, r.text).toBe(200);
    const row = await profileRow(made.profile.id);
    await pin(DIR, 6, "empty values", {
      answer: answerOfRun(r),
      kept: {
        city: row.city,
        street: row.street,
        first_name: row.first_name,
        billing_email: row.billing_email,
        weekend_availability: row.weekend_availability,
      },
    });
  });
});

describe("PUT /api/jobseekers/profile/:id/update: e-mail, status and documents", () => {
  it("an e-mail that another profile has is a 409; a new e-mail is stored on the profile and not on the sign-in account", async () => {
    const a = await makeProfile("admin", "mail-a");
    const b = await makeProfile("admin", "mail-b");
    const out: Record<string, unknown> = {};
    out["another profile's e-mail"] = answerOf(
      await put("admin", a.profile.id, { email: b.email })
    );
    out["a seeded e-mail"] = answerOf(
      await put("admin", a.profile.id, { email: JOBSEEKERS.sin.email })
    );
    const fresh = nextEmail("mail-new");
    const ok = await put("admin", a.profile.id, { email: fresh });
    expect(ok.status, ok.text).toBe(200);
    out["a new e-mail"] = {
      status: ok.status,
      storedEmail: (await profileRow(a.profile.id)).email === fresh,
    };
    out["the same e-mail"] = answerOfRun(
      await put("admin", a.profile.id, { email: fresh })
    );
    await pin(DIR, 7, "the e-mail", out);
  });

  it("a rejected profile that is changed goes back to pending and keeps its reason; a verified one stays verified", async () => {
    const out: Record<string, unknown> = {};
    const rejected = await makeProfile("admin", "rej");
    await patch("jobseeker_profiles", rejected.profile.id, {
      verification_status: "rejected",
      rejection_reason: "R9 blurry",
    });
    const r = await put("recruiter", rejected.profile.id, { city: "Oshawa" });
    expect(r.status, r.text).toBe(200);
    const row = await profileRow(rejected.profile.id);
    out.rejected = {
      status: r.status,
      verification_status: row.verification_status,
      rejection_reason: row.rejection_reason,
    };
    const verified = await makeProfile("admin", "ver");
    await patch("jobseeker_profiles", verified.profile.id, {
      verification_status: "verified",
      employee_id: "R9-V-1",
    });
    await put("recruiter", verified.profile.id, { city: "Oshawa" });
    const v = await profileRow(verified.profile.id);
    out.verified = {
      verification_status: v.verification_status,
      employee_id: v.employee_id,
    };
    const own = await makeProfile("admin", "rej-own");
    await patch("jobseeker_profiles", own.profile.id, {
      verification_status: "rejected",
      rejection_reason: "R9 expired",
    });
    const mine = await withToken(await own.token(), upd(own.profile.id), {
      method: "PUT",
      body: { bio: "R9 changed by the owner" },
    });
    out["the owner resubmits"] = {
      status: mine.status,
      verification_status: (await profileRow(own.profile.id))
        .verification_status,
    };
    await pin(DIR, 8, "rejected goes back to pending", out);
  });

  it("a verified profile that its own jobseeker saves goes back to pending in the same update (staff edits leave it verified); the form's later put-back to pending still works and logs its own line (inbox 167)", async () => {
    const out: Record<string, unknown> = {};
    const verify = async (tag: string) => {
      const made = await makeProfile("admin", tag);
      await patch("jobseeker_profiles", made.profile.id, {
        verification_status: "verified",
        employee_id: `R9-${tag}`,
      });
      return made;
    };
    const state = async (id: string) => {
      const row = await profileRow(id);
      return {
        verification_status: row.verification_status,
        rejection_reason: row.rejection_reason,
        employee_id: row.employee_id,
        city: row.city,
        first_name: row.first_name,
      };
    };

    // the owner changes identity fields of a verified profile: pending at once, the rest is stored as before
    const own = await verify("own-ver");
    const mine = await withToken(await own.token(), upd(own.profile.id), {
      method: "PUT",
      body: { firstName: "Renamed", dob: "1991-02-03", city: "Hamilton" },
    });
    expect(mine.status, mine.text).toBe(200);
    out["the owner changes a verified profile"] = {
      status: mine.status,
      answerStatus: mine.json.profile.verification_status,
      stored: await state(own.profile.id),
    };

    // any save counts, even one that changes nothing
    const same = await verify("own-same");
    const nothing = await withToken(await same.token(), upd(same.profile.id), {
      method: "PUT",
      body: {},
    });
    expect(nothing.status, nothing.text).toBe(200);
    out["the owner saves with nothing changed"] = {
      status: nothing.status,
      stored: await state(same.profile.id),
    };

    // staff in the write roles: the status stays
    const staffEdited = await verify("staff-ver");
    const byStaff: Record<string, unknown> = {};
    for (const role of SCREEN_WRITERS) {
      const r = await put(role, staffEdited.profile.id, { city: `By ${role}` });
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      byStaff[role] = (await state(staffEdited.profile.id)).verification_status;
    }
    out["staff edit a verified profile"] = byStaff;

    // a pending profile stays pending when its owner saves it
    const pending = await makeProfile("admin", "own-pend");
    const p = await withToken(await pending.token(), upd(pending.profile.id), {
      method: "PUT",
      body: { city: "Barrie" },
    });
    expect(p.status, p.text).toBe(200);
    out["the owner saves a pending profile"] = (
      await state(pending.profile.id)
    ).verification_status;

    // the form then asks for "pending" through the status route: it still answers and writes its own activity line
    const linesBefore = (await jobseekerActivity()).length;
    const putBack = await withToken(
      await own.token(),
      `/api/jobseekers/profile/${own.profile.id}/status`,
      {
        method: "PUT",
        body: { status: "pending" },
      }
    );
    expect(putBack.status, putBack.text).toBe(200);
    const putBackLines = (await jobseekerActivity()).slice(linesBefore);
    expect(putBackLines.map((a) => a.action_type)).toEqual([
      "pending_jobseeker",
    ]);
    out["the form's put-back to pending afterwards"] = {
      status: putBack.status,
      stored: await state(own.profile.id),
      activity: putBackLines.map((a) => ({
        action_type: a.action_type,
        displayMessage: a.display_message,
        oldStatus: a.metadata.oldStatus,
        newStatus: a.metadata.newStatus,
      })),
    };
    await pin(
      DIR,
      11,
      "a verified profile goes back to pending when its owner saves it",
      out
    );
  });

  it("documents: a changed document gets a new id, an unchanged one keeps its id, the required ones are checked on what the profile would hold, and the AI check is called only when documents are sent", async () => {
    const out: Record<string, unknown> = {};
    const docs = documentsFor(7);
    const made = await makeProfile("admin", "docs", { documents: docs });
    const ids = (row: any) => row.documents.map((d: any) => d.id);
    const idsBefore = ids(await profileRow(made.profile.id));
    const calls0 = aiChecks().length;
    // same documents, one title changed
    const r1 = await put("admin", made.profile.id, {
      documents: [{ ...docs[0], documentTitle: "R9 renamed" }, docs[1]],
    });
    expect(r1.status, r1.text).toBe(200);
    const after = await profileRow(made.profile.id);
    out["a title changed"] = {
      status: r1.status,
      firstIdChanged: ids(after)[0] !== idsBefore[0],
      secondIdKept: ids(after)[1] === idsBefore[1],
      aiChecks: (await newAiChecks(calls0, 1)).map((c) => c.path),
    };
    const calls1 = aiChecks().length;
    const r2 = await put("admin", made.profile.id, { city: "Barrie" });
    out["no documents sent"] = {
      status: r2.status,
      aiChecks: (await newAiChecks(calls1, 0)).length,
    };
    out["documents without the SIN one"] = answerOf(
      await put("admin", made.profile.id, { documents: [docs[1]] })
    );
    out["documents without the id one"] = answerOf(
      await put("admin", made.profile.id, { documents: [docs[0]] })
    );
    out["an empty list"] = answerOf(
      await put("admin", made.profile.id, { documents: [] })
    );
    out["a SIN that starts with 9 and no work permit document"] = answerOf(
      await put("admin", made.profile.id, { sinNumber: "900000020" })
    );
    out["a SIN that starts with 9 and a work permit document"] = {
      status: (
        await put("admin", made.profile.id, {
          sinNumber: "900000020",
          documents: [
            ...docs,
            {
              documentType: "work_permit",
              documentPath: "r9-nobody/wp.pdf",
              documentFileName: "wp.pdf",
            },
          ],
        })
      ).status,
    };
    out["the stored SIN after those"] = (
      await profileRow(made.profile.id)
    ).sin_number;
    await pin(DIR, 9, "documents", out);
  });

  it("the activity line: who, what, the names of the fields sent (not the documents) and whether documents came with it", async () => {
    const made = await makeProfile("admin", "act");
    await put("recruiter_manager", made.profile.id, {
      city: "Sarnia",
      payRate: "21.00",
    });
    const lines = (await jobseekerActivity()).filter(
      (a) => a.action_type === "update_jobseeker"
    );
    await pin(DIR, 10, "the activity line", lines.slice(-1));
  });
});
