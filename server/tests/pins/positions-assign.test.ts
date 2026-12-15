// API pins for assigning a jobseeker to a position and removing one (R-8, recorded on the code as it is, before the split):
//   POST   /api/positions/:id/assign                `authorizeExactRoles` admin, recruiter, recruiter manager, recruiter director
//   DELETE /api/positions/:id/assign/:candidateId   `authorizeExactRoles` admin, recruiter manager, recruiter director
//
// The candidate is named by user id (not by profile id). Assigning checks the position, refuses a subcategory position,
// the candidate's profile, a second active assignment and a full position; it sends the jobseeker an assignment e-mail
// unless the body says `sendEmail` is `false` or "false" (any other value, 0 and null included, sends). Removing deletes
// the assignment row and sends a removal e-mail unless `sendEmail` (query first, body second) is false, "false", 0 or
// "0". The test server's e-mail goes to a recorder: the pins store who each message went to, from whom, its subject and
// its attachments, never its text.
//
// Writes only on positions this file makes (title "R8 ..."), whose assignments go with them.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JOBSEEKERS, stack } from "../support/api";
import { psql } from "../support/stack.mjs";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  answerOfRun,
  assign,
  assignmentCount,
  assignmentRows,
  ASSIGNERS,
  call,
  DELETERS,
  emailsSent,
  generic,
  jobseekerId,
  makePosition,
  makeSubcategory,
  newEmails,
  NO_SUCH_ID,
  NOT_ASSIGNERS,
  NOT_DELETERS,
  patch,
  positionActivity,
  positionRow,
  POSITION,
  refusedWrites,
  seededState,
  stampless,
  sweepPositions,
} from "./position-helpers";

const ASSIGN = "api-positions-assign";
const REMOVE = "api-positions-unassign";

beforeAll(sweepPositions);
afterAll(sweepPositions);

/** What a recorded message says about who gets it: never the text. */
const mail = (m: Record<string, any>) => ({
  to: m.to,
  cc: m.cc,
  bcc: m.bcc,
  from: m.from,
  // the subject names the position: the counter in the title this file's tests made is not part of what is pinned
  subject: String(m.subject).replace(/R8 ([a-z0-9]+) \d{3}/g, "R8 $1 <n>"),
  attachments: m.attachments,
  hasHtml: m.htmlLength > 0,
  hasText: m.textLength > 0,
});
const remove = (
  who: Parameters<typeof call>[0],
  positionId: string,
  candidateId: string,
  query = "",
  body?: unknown
) =>
  call(who, `/api/positions/${positionId}/assign/${candidateId}${query}`, {
    method: "DELETE",
    body,
  });
const rows = async (positionId: string) =>
  (await assignmentRows(positionId)).map((a) => ({
    candidate: Object.entries(JOBSEEKERS).find(
      ([, v]) => v.id === a.candidate_id
    )?.[0],
    start_date: a.start_date,
    end_date: a.end_date,
    status: a.status,
  }));

describe("POST /api/positions/:id/assign", () => {
  it("the four roles (and the super admin) assign; the bookkeeper, the accountant manager, sales and a jobseeker are refused; the answer, the stored row and the mail", async () => {
    const out: Record<string, any> = {};
    for (const role of ASSIGNERS) {
      const made = await makePosition("admin", "as");
      const before = emailsSent().length;
      const r = await assign(role, made.id, jobseekerId("sin"));
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const sent = await newEmails(before, 1);
      expect(sent.length, role).toBe(1);
      out[role] = {
        status: r.status,
        answer: {
          ...stampless(r.json),
          assignedJobseekers: r.json.assignedJobseekers.length,
          position: generic(r.json.position),
          assignment: generic(r.json.assignment),
        },
        stored: await rows(made.id),
        mail: mail(sent[0]),
      };
      // the answers differ only where the person who made it, the position and its code do
      (out[role].answer.position as any).title = "<title>";
      (out[role].answer.position as any).position_code = "<code>";
      (out[role].answer.assignment as any).position_id = "<id>";
      (out[role].answer.assignment as any).created_by_user_id = "<who>";
      (out[role].answer.assignment as any).updated_by_user_id = "<who>";
      (out[role].answer.assignment as any).candidate_id = "<sin>";
    }
    for (const role of ASSIGNERS) expect(out[role], role).toEqual(out.admin);
    const target = await makePosition("admin", "js");
    const before = emailsSent().length;
    const refused = await refusedWrites(
      [...NOT_ASSIGNERS, "jobseeker"],
      (who) => assign(who, target.id, jobseekerId("sin")),
      async () => (await assignmentRows(target.id)).length === 0
    );
    expect((await newEmails(before, 0)).length).toBe(0);
    await pin(ASSIGN, 1, "assigned by each role", {
      roles: [...ASSIGNERS],
      ...out.admin,
      refused,
      ...(await noTokenAnswers(`/api/positions/${target.id}/assign`, {
        method: "POST",
        body: { candidateId: jobseekerId("sin") },
      })),
    });
  });

  it("every refusal and every case the route handles, each with nothing sent and nothing stored but where said", async () => {
    const full = await makePosition("admin", "full", { numberOfPositions: 1 });
    expect(
      (await assign("admin", full.id, jobseekerId("sin"), { sendEmail: false }))
        .status
    ).toBe(200);
    const roomy = await makePosition("admin", "roomy", {
      numberOfPositions: 3,
    });
    expect(
      (
        await assign("admin", roomy.id, jobseekerId("sin"), {
          sendEmail: false,
        })
      ).status
    ).toBe(200);
    const sub = await makeSubcategory("admin", "sub");
    const before = emailsSent().length;
    const out: Record<string, unknown> = {
      "no candidate in the body": answerOfRun(
        await call("admin", `/api/positions/${roomy.id}/assign`, {
          method: "POST",
          body: {},
        })
      ),
      "no body at all": answerOfRun(
        await call("admin", `/api/positions/${roomy.id}/assign`, {
          method: "POST",
        })
      ),
      "a position nobody has": answerOfRun(
        await assign("admin", NO_SUCH_ID, jobseekerId("cash"))
      ),
      "a position id that is not an id": answerOfRun(
        await assign("admin", "not-an-id", jobseekerId("cash"))
      ),
      "a subcategory position": answerOfRun(
        await assign("admin", sub.id, jobseekerId("cash"))
      ),
      "the seeded subcategory position": answerOfRun(
        await assign("admin", POSITION.training, jobseekerId("cash"))
      ),
      "a user nobody has": answerOfRun(
        await assign("admin", roomy.id, NO_SUCH_ID)
      ),
      "a candidate id that is not an id": answerOfRun(
        await assign("admin", roomy.id, "not-an-id")
      ),
      "an account with no jobseeker profile (the admin's own id)": answerOfRun(
        await assign("admin", roomy.id, "00000000-0000-4000-8000-000000000001")
      ),
      "already assigned": answerOfRun(
        await assign("admin", roomy.id, jobseekerId("sin"))
      ),
      "no slot left": answerOfRun(
        await assign("admin", full.id, jobseekerId("cash"))
      ),
      "no start date": answerOfRun(
        await assign("admin", roomy.id, jobseekerId("cash"), {
          startDate: undefined,
        })
      ),
      "a start date that is not a date": answerOfRun(
        await assign("admin", roomy.id, jobseekerId("cash"), {
          startDate: "banana",
        })
      ),
      "an empty start date": answerOfRun(
        await assign("admin", roomy.id, jobseekerId("cash"), {
          startDate: "",
        })
      ),
      "a start date that does not exist (30 February)": answerOfRun(
        await assign("admin", roomy.id, jobseekerId("cash"), {
          startDate: "2027-02-30",
        })
      ),
      "a start date that is a number": answerOfRun(
        await assign("admin", roomy.id, jobseekerId("cash"), {
          startDate: 20270104,
        })
      ),
      "a start date that is null": answerOfRun(
        await assign("admin", roomy.id, jobseekerId("cash"), {
          startDate: null,
        })
      ),
    };
    for (const [k, v] of Object.entries(out))
      expect((v as any).status, k).toBeGreaterThanOrEqual(400);
    expect(await rows(roomy.id)).toHaveLength(1);
    expect((await newEmails(before, 0)).length).toBe(0);
    await pin(ASSIGN, 2, "what is refused", out);
  });

  it("the dates decide the status: a start date after today is upcoming, one before is active; no end date, an empty one and null are open-ended (null in the table); an end date that is not a date is a 400", async () => {
    const made = await makePosition("admin", "dates", { numberOfPositions: 6 });
    const cases: Array<[string, string, Record<string, unknown>]> = [
      [
        "start in the past",
        "sin",
        { startDate: "2020-01-06", endDate: "2098-06-30" },
      ],
      [
        "start far in the future",
        "cash",
        { startDate: "2098-01-05", endDate: "2098-06-30" },
      ],
      [
        "start with a time",
        "hybrid",
        { startDate: "2098-02-02T09:00:00Z", endDate: "2098-06-30T00:00:00Z" },
      ],
      ["no end date", "corp", { startDate: "2020-02-03", endDate: undefined }],
      [
        "an empty end date",
        "hybridEt",
        { startDate: "2020-02-03", endDate: "" },
      ],
    ];
    // two more end dates on a second position (the five seeded jobseekers are all used on the first)
    const second = await makePosition("admin", "dates2", {
      numberOfPositions: 3,
    });
    const secondCases: Array<[string, string, Record<string, unknown>]> = [
      [
        "an end date that is null",
        "sin",
        { startDate: "2020-02-03", endDate: null },
      ],
      [
        "an end date that is not a date",
        "cash",
        { startDate: "2020-02-03", endDate: "banana" },
      ],
    ];
    const out: Record<string, unknown> = {};
    for (const [positionId, name, key, dates] of [
      ...cases.map(([n, k, d]) => [made.id, n, k, d] as const),
      ...secondCases.map(([n, k, d]) => [second.id, n, k, d] as const),
    ]) {
      const r = await assign(
        "admin",
        positionId,
        jobseekerId(key as keyof typeof JOBSEEKERS),
        {
          sendEmail: false,
          startDate: undefined,
          endDate: undefined,
          ...dates,
        }
      );
      out[name] = {
        status: r.status,
        assignment: r.json?.assignment && {
          start_date: r.json.assignment.start_date,
          end_date: r.json.assignment.end_date,
          status: r.json.assignment.status,
        },
        error: r.json?.error,
      };
    }
    out["the position afterwards"] = {
      assigned_jobseekers: (
        (await positionRow(made.id)).assigned_jobseekers as string[]
      ).length,
      stored: await rows(made.id),
    };
    out["the second position afterwards"] = { stored: await rows(second.id) };
    await pin(ASSIGN, 3, "dates and status", out);
  });

  it("an assignment that ended but was never marked completed does not block a new one: it is marked completed", async () => {
    const made = await makePosition("admin", "ended", { numberOfPositions: 2 });
    expect(
      (await assign("admin", made.id, jobseekerId("sin"), { sendEmail: false }))
        .status
    ).toBe(200);
    const [first] = await assignmentRows(made.id);
    await patch("position_candidate_assignments", first.id, {
      start_date: "2025-01-06",
      end_date: "2025-06-30",
    });
    const again = await assign("admin", made.id, jobseekerId("sin"), {
      sendEmail: false,
    });
    await pin(ASSIGN, 4, "an old assignment is closed", {
      status: again.status,
      stored: await rows(made.id),
    });
  });

  it("a second assignment of the same jobseeker over days of an earlier one is refused (inbox 154); one after it, or over a cancelled one, is not", async () => {
    const made = await makePosition("admin", "overlap", {
      numberOfPositions: 3,
    });
    const sin = jobseekerId("sin");
    expect(
      (await assign("admin", made.id, sin, { sendEmail: false })).status
    ).toBe(200);
    const [first] = await assignmentRows(made.id);
    // an earlier assignment, ended and marked completed: 6 Jan to 30 Jun 2025
    await patch("position_candidate_assignments", first.id, {
      start_date: "2025-01-06",
      end_date: "2025-06-30",
      status: "completed",
    });
    for (const [startDate, endDate] of [
      ["2025-06-01", "2025-12-31"], // starts before it ends
      ["2024-12-01", "2025-01-06"], // ends on its first day
      ["2025-02-01", ""], // open-ended, starts inside it
    ]) {
      const refused = await assign("admin", made.id, sin, {
        sendEmail: false,
        startDate,
        endDate,
      });
      expect(refused.status, `${startDate} to ${endDate}`).toBe(400);
      expect(refused.json).toEqual({
        error: "Candidate already assigned to this position for these dates",
        code: "ASSIGNMENT_OVERLAP",
      });
    }
    expect(await assignmentRows(made.id)).toHaveLength(1);
    // the day after it ended: accepted
    const after = await assign("admin", made.id, sin, {
      sendEmail: false,
      startDate: "2025-07-01",
      endDate: "2025-08-31",
    });
    expect(after.status).toBe(200);
    // a cancelled assignment over the same days does not count
    const [, second] = await assignmentRows(made.id);
    await patch("position_candidate_assignments", second.id, {
      status: "cancelled",
    });
    const overCancelled = await assign("admin", made.id, sin, {
      sendEmail: false,
      startDate: "2025-07-15",
      endDate: "2025-08-15",
    });
    expect(overCancelled.status).toBe(200);
    expect(await assignmentRows(made.id)).toHaveLength(3);
  });

  it('the e-mail: to the jobseeker only, from the assignments address, once; `sendEmail` false and "false" send none, anything else sends', async () => {
    const out: Record<string, unknown> = {};
    const values: Array<[string, unknown]> = [
      ["sendEmail left out", undefined],
      ["sendEmail true", true],
      ["sendEmail false", false],
      ["sendEmail the text false", "false"],
      ["sendEmail the text true", "true"],
      ["sendEmail 0", 0],
      ["sendEmail null", null],
      ["sendEmail the text 0", "0"],
    ];
    for (const [name, value] of values) {
      const made = await makePosition("admin", "mail");
      const before = emailsSent().length;
      const r = await assign("recruiter", made.id, jobseekerId("hybrid"), {
        sendEmail: value,
      });
      expect(r.status, `${name}: ${r.text}`).toBe(200);
      const sent = await newEmails(
        before,
        value === false || value === "false" ? 0 : 1
      );
      out[name] = { status: r.status, sent: sent.map(mail) };
    }
    const queryMade = await makePosition("admin", "mail");
    const beforeQuery = emailsSent().length;
    await call(
      "admin",
      `/api/positions/${queryMade.id}/assign?sendEmail=false`,
      {
        method: "POST",
        body: { candidateId: jobseekerId("cash"), startDate: "2027-01-04" },
      }
    );
    out["sendEmail=false in the query only (ignored)"] = {
      sent: (await newEmails(beforeQuery, 1)).map(mail),
    };
    // (a profile with no e-mail address cannot be tested: the column is NOT NULL, so the route's "no address, no mail"
    // line is never reached)
    await pin(ASSIGN, 5, "the assignment e-mail", out);
  });

  it("when the last step fails (writing the assigned list back to the position) the answer says assign, and the new assignment stays", async () => {
    // A fault made in the local test database for this one position only: the write of its assigned list fails. The
    // assignment row is made first, so it stays (nothing is rolled back).
    const dbUrl = stack().dbUrl;
    const run = (sql: string) => {
      const r = psql(dbUrl, { sql, singleTransaction: false });
      expect(r.status, r.stderr).toBe(0);
    };
    const made = await makePosition("admin", "fault", {
      numberOfPositions: 2,
    });
    run(`
      CREATE OR REPLACE FUNCTION public.r8_fail_assigned_write() RETURNS trigger AS $$
      BEGIN
        IF NEW.title LIKE 'R8 fault%' AND NEW.assigned_jobseekers IS DISTINCT FROM OLD.assigned_jobseekers THEN
          RAISE EXCEPTION 'R8 fault: the assigned list cannot be written';
        END IF;
        RETURN NEW;
      END $$ LANGUAGE plpgsql;
      DROP TRIGGER IF EXISTS r8_fail_assigned_write ON public.positions;
      CREATE TRIGGER r8_fail_assigned_write BEFORE UPDATE ON public.positions
        FOR EACH ROW EXECUTE FUNCTION public.r8_fail_assigned_write();`);
    let r;
    try {
      r = await assign("admin", made.id, jobseekerId("sin"), {
        sendEmail: false,
      });
    } finally {
      run(`
        DROP TRIGGER IF EXISTS r8_fail_assigned_write ON public.positions;
        DROP FUNCTION IF EXISTS public.r8_fail_assigned_write();`);
    }
    await pin(ASSIGN, 7, "the last step fails", {
      answer: answerOfRun(r),
      theAssignmentStays: await rows(made.id),
      theListWasNotWritten: (await positionRow(made.id)).assigned_jobseekers,
    });
  });

  it("the server logs the assignment (who, the position, the client, whether a mail was asked for) and the seeded rows are as they were", async () => {
    const before = await seededState();
    await sweepPositions();
    const made = await makePosition("admin", "log", { numberOfPositions: 2 });
    await assign("recruiter", made.id, jobseekerId("sin"));
    await assign("recruiter", made.id, jobseekerId("cash"), {
      sendEmail: false,
    });
    // the logger writes without waiting, so two assignments a moment apart can land in either order: pin them in the order made
    const lines = (await positionActivity())
      .filter((l) => l.action_type === "assign_jobseeker")
      .sort(
        (a, b) =>
          a.metadata.totalAssignedCandidates -
          b.metadata.totalAssignedCandidates
      );
    expect(lines.length).toBe(2);
    await pin(ASSIGN, 6, "the activity lines", { lines });
    expect(await seededState()).toEqual(before);
  });
});

describe("DELETE /api/positions/:id/assign/:candidateId", () => {
  it("the three roles of the button (and the super admin) remove a jobseeker; the recruiter, the bookkeeper, the accountant manager, sales and a jobseeker are refused; the answer, the table and the mail", async () => {
    const out: Record<string, any> = {};
    for (const role of DELETERS) {
      const made = await makePosition("admin", "rm", { numberOfPositions: 2 });
      await assign("admin", made.id, jobseekerId("sin"), { sendEmail: false });
      await assign("admin", made.id, jobseekerId("cash"), { sendEmail: false });
      const before = emailsSent().length;
      const r = await remove(role, made.id, jobseekerId("sin"));
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const sent = await newEmails(before, 1);
      out[role] = {
        status: r.status,
        message: r.json.message,
        assignedJobseekers: r.json.assignedJobseekers.length,
        position: {
          ...generic(r.json.position),
          title: "<title>",
          position_code: "<code>",
        },
        stored: await rows(made.id),
        mail: mail(sent[0]),
      };
    }
    for (const role of DELETERS) expect(out[role], role).toEqual(out.admin);
    const target = await makePosition("admin", "js");
    await assign("admin", target.id, jobseekerId("sin"), { sendEmail: false });
    const before = emailsSent().length;
    const refused = await refusedWrites(
      [...NOT_DELETERS, "jobseeker"],
      (who) => remove(who, target.id, jobseekerId("sin")),
      async () => (await assignmentRows(target.id)).length === 1
    );
    expect((await newEmails(before, 0)).length).toBe(0);
    await pin(REMOVE, 1, "removed by each role of the button", {
      roles: [...DELETERS],
      ...out.admin,
      refused,
      ...(await noTokenAnswers(
        `/api/positions/${target.id}/assign/${jobseekerId("sin")}`,
        { method: "DELETE" }
      )),
    });
  });

  it("every refusal: a position or a jobseeker nobody has, nobody assigned, a finished assignment; nothing sent, nothing removed", async () => {
    const made = await makePosition("admin", "rmno", { numberOfPositions: 2 });
    await assign("admin", made.id, jobseekerId("sin"), { sendEmail: false });
    await assign("admin", made.id, jobseekerId("cash"), { sendEmail: false });
    const [, second] = await assignmentRows(made.id);
    await patch("position_candidate_assignments", second.id, {
      status: "completed",
    });
    const before = emailsSent().length;
    const out: Record<string, unknown> = {
      "a position nobody has": answerOfRun(
        await remove("admin", NO_SUCH_ID, jobseekerId("sin"))
      ),
      "a position id that is not an id": answerOfRun(
        await remove("admin", "not-an-id", jobseekerId("sin"))
      ),
      "a user nobody has": answerOfRun(
        await remove("admin", made.id, NO_SUCH_ID)
      ),
      "a candidate id that is not an id": answerOfRun(
        await remove("admin", made.id, "not-an-id")
      ),
      "a jobseeker who is not on this position": answerOfRun(
        await remove("admin", made.id, jobseekerId("hybrid"))
      ),
      "an assignment that is completed": answerOfRun(
        await remove("admin", made.id, jobseekerId("cash"))
      ),
    };
    for (const [k, v] of Object.entries(out))
      expect((v as any).status, k).toBeGreaterThanOrEqual(400);
    expect(await assignmentRows(made.id)).toHaveLength(2);
    expect((await newEmails(before, 0)).length).toBe(0);
    await pin(REMOVE, 2, "what is refused", out);
  });

  it('the e-mail: to the jobseeker, once; `sendEmail` in the query (false, "false", 0, "0") or in the body (false) sends none; the query wins over the body', async () => {
    const out: Record<string, unknown> = {};
    const cases: Array<[string, string, unknown]> = [
      ["no sendEmail", "", undefined],
      ["query sendEmail=true", "?sendEmail=true", undefined],
      ["query sendEmail=false", "?sendEmail=false", undefined],
      ["query sendEmail=0", "?sendEmail=0", undefined],
      ["query sendEmail=no (any other text sends)", "?sendEmail=no", undefined],
      ["body sendEmail false", "", { sendEmail: false }],
      ["body sendEmail the text false", "", { sendEmail: "false" }],
      ["body sendEmail 0", "", { sendEmail: 0 }],
      [
        "query true, body false: the query wins",
        "?sendEmail=true",
        { sendEmail: false },
      ],
      [
        "query false, body true: the query wins",
        "?sendEmail=false",
        { sendEmail: true },
      ],
    ];
    for (const [name, query, body] of cases) {
      const made = await makePosition("admin", "rmmail");
      await assign("admin", made.id, jobseekerId("hybrid"), {
        sendEmail: false,
      });
      const none =
        query.includes("false") ||
        query.endsWith("=0") ||
        (query === "" &&
          body !== undefined &&
          ["false", 0, false].includes((body as any).sendEmail));
      const before = emailsSent().length;
      const r = await remove(
        "recruiter_manager",
        made.id,
        jobseekerId("hybrid"),
        query,
        body
      );
      expect(r.status, `${name}: ${r.text}`).toBe(200);
      const sent = await newEmails(before, none ? 0 : 1);
      out[name] = { status: r.status, sent: sent.map(mail) };
    }
    await pin(REMOVE, 3, "the removal e-mail", out);
  });

  it("removing frees the slot, and the server logs the removal; the seeded rows are as they were", async () => {
    const before = await seededState();
    await sweepPositions();
    const made = await makePosition("admin", "rmlog", { numberOfPositions: 1 });
    await assign("admin", made.id, jobseekerId("sin"), { sendEmail: false });
    const full = await assign("admin", made.id, jobseekerId("cash"), {
      sendEmail: false,
    });
    expect(full.status).toBe(400);
    await remove(
      "recruiter_director",
      made.id,
      jobseekerId("sin"),
      "?sendEmail=false"
    );
    const again = await assign("admin", made.id, jobseekerId("cash"), {
      sendEmail: false,
    });
    expect(again.status, again.text).toBe(200);
    expect(await assignmentCount()).toBe(8);
    const lines = (await positionActivity()).filter(
      (l) => l.action_type === "remove_jobseeker"
    );
    expect(lines.length).toBe(1);
    await pin(REMOVE, 4, "the activity line", { line: lines[0] });
    expect(await seededState()).toEqual(before);
  });
});
