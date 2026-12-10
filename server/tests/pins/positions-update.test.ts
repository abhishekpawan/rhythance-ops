// API pins for PUT /api/positions/:id (R-8, recorded on the code as it is, before the split).
//
// `authorizeExactRoles` with the three roles the Edit Position screen is offered to (admin, recruiter manager and
// recruiter director; the super admin is an admin): those four accounts change a position, the recruiter, the bookkeeper,
// the accountant manager, sales and a jobseeker get 403 and nothing changes (since DEV-11, inbox 126). The same
// required fields and date rules as the create (the date rule is skipped when the body says `isDraft`), then the body
// replaces every column it names; what it leaves out is not written. When the dates change, the assignments follow
// twice: the database trigger of migration 028 (against the database's own date) and the route's own cascade (against
// the server's clock): the pins use dates far from both, so a run on any day gives the same answer.
//
// Writes only on positions this file makes (title "R8 ..."), removed in `beforeAll` and `afterAll`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAFF } from "../support/api";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  ALL_STAFF,
  answerOfRun,
  assign,
  assignmentRows,
  Body,
  BEYOND_SCREEN,
  call,
  CLIENT,
  generic,
  groupRows,
  jobseekerId,
  makePosition,
  makeSubcategory,
  NO_SUCH_ID,
  nextTitle,
  patch,
  positionActivity,
  positionBody,
  positionRow,
  refusedWrites,
  SCREEN_WRITERS,
  seededState,
  subcategoryBody,
  sweepPositions,
} from "./position-helpers";

const DIR = "api-positions-update";
const put = (who: Parameters<typeof call>[0], id: string, body: unknown) =>
  call(who, `/api/positions/${id}`, { method: "PUT", body });

beforeAll(sweepPositions);
afterAll(sweepPositions);

const plain = (x: any) =>
  x && {
    ...generic(x),
    title: String(x.title).replace(/R8 [a-z0-9 ]+? \d{3}/, "<title>"),
    position_code: x.position_code ? "<code>" : x.position_code,
  };

/** The assignments of a position as the pins keep them: who, the dates, the status. */
async function assignments(positionId: string) {
  const who = (id: string) =>
    Object.entries({
      sin: jobseekerId("sin"),
      cash: jobseekerId("cash"),
      hybrid: jobseekerId("hybrid"),
    }).find(([, v]) => v === id)?.[0] ?? id;
  return (await assignmentRows(positionId))
    .map((a) => ({
      who: who(a.candidate_id),
      start_date: a.start_date,
      end_date: a.end_date,
      status: a.status,
    }))
    .sort((a, b) => (a.who < b.who ? -1 : 1));
}

describe("PUT /api/positions/:id", () => {
  it("the roles of the screen (and the super admin) change a position they did not make: 200, the same stored row, the editor is the caller, the maker stays; the other staff accounts and a jobseeker are refused", async () => {
    const out: Record<string, any> = {};
    for (const role of SCREEN_WRITERS) {
      const made = await makePosition(
        role === "admin" ? "recruiter_manager" : "admin",
        "role"
      );
      const r = await put(
        role,
        made.id,
        positionBody(made.title, {
          positionCode: made.position_code,
          city: "Ottawa",
          notes: "R8-PIN edited",
        })
      );
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const row = await positionRow(made.id);
      expect(row.updated_by_user_id, role).toBe(STAFF[role].id);
      expect(row.created_by_user_id, role).not.toBe(STAFF[role].id);
      expect(row.city).toBe("Ottawa");
      out[role] = {
        status: r.status,
        message: r.json.message,
        answer: plain(r.json.position),
        row: plain(row),
      };
    }
    for (const role of SCREEN_WRITERS)
      expect(out[role], role).toEqual(out.admin);
    const target = await makePosition("admin", "js");
    const refused = await refusedWrites(
      [...BEYOND_SCREEN, "jobseeker"],
      (who) =>
        put(
          who,
          target.id,
          positionBody(target.title, {
            positionCode: target.position_code,
            city: "Hacked",
          })
        ),
      async () => (await positionRow(target.id)).city === "Toronto"
    );
    await pin(DIR, 1, "changed by each staff role", {
      roles: [...SCREEN_WRITERS],
      ...out.admin,
      refused,
      ...(await noTokenAnswers(`/api/positions/${target.id}`, {
        method: "PUT",
        body: positionBody(target.title),
      })),
    });
  });

  it("the body replaces every column it names and writes nothing it leaves out", async () => {
    const made = await makePosition("admin", "full", {
      positionNumber: "R8-N-2",
      clientManager: "Test Recruiter Manager",
      overtimeEnabled: true,
      overtimeHours: "40",
      overtimeBillRate: "52.50",
      overtimePayRate: "30",
      showOnJobPortal: true,
      stat: true,
    });
    const before = await positionRow(made.id);
    const r = await put(
      "recruiter_director",
      made.id,
      positionBody(made.title, {
        positionCode: made.position_code,
        showOnJobPortal: undefined,
        stat: undefined,
        overtimeEnabled: undefined,
        overtimeHours: undefined,
        overtimeBillRate: undefined,
        overtimePayRate: undefined,
        markup: undefined,
        premiumPayRate: undefined,
        regularPayRate: "21.25",
        billRate: "36.99",
      })
    );
    expect(r.status, r.text).toBe(200);
    await pin(DIR, 2, "a body that leaves fields out", {
      before: plain(before),
      after: plain(await positionRow(made.id)),
    });
  });

  it("each required field, missing, empty or zero, is a 400 that names the first missing; a position nobody has is a 404 before that; nothing is changed", async () => {
    const made = await makePosition("admin", "req");
    const required = [
      "client",
      "title",
      "startDate",
      "description",
      "streetAddress",
      "city",
      "province",
      "postalCode",
      "employmentTerm",
      "employmentType",
      "positionCategory",
      "experience",
      "payrateType",
      "numberOfPositions",
      "regularPayRate",
      "billRate",
      "preferredPaymentMethod",
      "terms",
      "notes",
    ];
    const out: Record<string, unknown> = {};
    for (const field of required) {
      const body = positionBody(made.title);
      delete body[field];
      out[`${field} left out`] = answerOfRun(await put("admin", made.id, body));
    }
    out["numberOfPositions 0"] = answerOfRun(
      await put(
        "admin",
        made.id,
        positionBody(made.title, { numberOfPositions: 0 })
      )
    );
    out["no documents ticked"] = answerOfRun(
      await put(
        "admin",
        made.id,
        positionBody(made.title, { documentsRequired: { sin: false } })
      )
    );
    out["no such position, with a good body"] = answerOfRun(
      await put("admin", NO_SUCH_ID, positionBody(made.title))
    );
    out["no such position, with an empty body"] = answerOfRun(
      await put("admin", NO_SUCH_ID, {})
    );
    out["not an id"] = answerOfRun(
      await put("admin", "not-an-id", positionBody(made.title))
    );
    out["no such client"] = answerOfRun(
      await put(
        "admin",
        made.id,
        positionBody(made.title, { client: NO_SUCH_ID })
      )
    );
    for (const [k, v] of Object.entries(out)) {
      const s = (v as any).status;
      expect([400, 404], k).toContain(s);
    }
    expect((await positionRow(made.id)).city).toBe("Toronto");
    await pin(DIR, 3, "what is refused", out);
  });

  it("the dates: end on or before the start is a 400, and a body that says it is a draft is not one: the key is dropped (inbox 128); no end date and empty strings are fine", async () => {
    const made = await makePosition("admin", "date");
    const body = (over: Body) =>
      positionBody(made.title, { positionCode: made.position_code, ...over });
    const out: Record<string, unknown> = {
      "end equals start": answerOfRun(
        await put(
          "admin",
          made.id,
          body({ startDate: "2027-02-01", endDate: "2027-02-01" })
        )
      ),
      "end before start": answerOfRun(
        await put(
          "admin",
          made.id,
          body({ startDate: "2027-02-01", endDate: "2027-01-01" })
        )
      ),
    };
    const draftBody = await put(
      "admin",
      made.id,
      body({ startDate: "2027-02-01", endDate: "2027-01-01", isDraft: true })
    );
    out[
      "end before start, isDraft true: the key is dropped, the date rule applies, nothing changed"
    ] = {
      ...answerOfRun(draftBody),
      isDraftStored: (await positionRow(made.id)).is_draft,
      dates: [
        (await positionRow(made.id)).start_date,
        (await positionRow(made.id)).end_date,
      ],
    };
    const noEnd = await put(
      "admin",
      made.id,
      body({ startDate: "2027-03-01", endDate: undefined })
    );
    out["no end date: the old one stays"] = {
      status: noEnd.status,
      dates: [
        (await positionRow(made.id)).start_date,
        (await positionRow(made.id)).end_date,
      ],
    };
    const emptyEnd = await put(
      "admin",
      made.id,
      body({ startDate: "2027-03-01", endDate: "" })
    );
    out["an empty end date: the old one stays"] = {
      status: emptyEnd.status,
      dates: [
        (await positionRow(made.id)).start_date,
        (await positionRow(made.id)).end_date,
      ],
    };
    out["a date that is not a date"] = answerOfRun(
      await put("admin", made.id, body({ startDate: "banana" }))
    );
    await pin(DIR, 4, "dates", out);
  });

  it("changing the dates moves the assignments (the 028 trigger and the route's cascade): longer, shorter, in the past, in the future, no change", async () => {
    const out: Record<string, unknown> = {};
    const setup = async (tag: string, over: Body = {}) => {
      // far in the future, so that neither the database's date (the trigger) nor the server's stopped clock changes the
      // answer whatever day this runs
      const made = await makePosition("admin", tag, {
        startDate: "2098-01-05",
        endDate: "2098-06-30",
        numberOfPositions: 4,
        ...over,
      });
      for (const key of ["sin", "cash"] as const) {
        const r = await assign("admin", made.id, jobseekerId(key), {
          sendEmail: false,
          startDate: "2098-01-05",
          endDate: "2098-06-30",
        });
        expect(r.status, r.text).toBe(200);
      }
      return made;
    };
    const change = async (made: any, dates: Body) => {
      const r = await put(
        "admin",
        made.id,
        positionBody(made.title, { positionCode: made.position_code, ...dates })
      );
      const row = await positionRow(made.id);
      return {
        status: r.status,
        position: {
          start_date: row.start_date,
          end_date: row.end_date,
          assigned_jobseekers: (row.assigned_jobseekers as string[]).length,
        },
        answerAssigned: (r.json?.position?.assigned_jobseekers as string[])
          ?.length,
        assignments: await assignments(made.id),
      };
    };
    const a = await setup("028a");
    out["the end date moves later"] = await change(a, {
      endDate: "2098-12-31",
    });
    const b = await setup("028b");
    out["both dates move to the past: the assignments are completed"] =
      await change(b, {
        startDate: "2020-01-06",
        endDate: "2020-06-01",
      });
    const c = await setup("028c");
    out["both dates move far into the future: the assignments are upcoming"] =
      await change(c, {
        startDate: "2099-01-04",
        endDate: "2099-12-31",
      });
    const d = await setup("028d");
    out["the dates are sent but did not change"] = await change(d, {
      startDate: "2098-01-05",
      endDate: "2098-06-30",
    });
    const e = await setup("028e");
    out["an empty end date does not take the end date away"] = await change(e, {
      endDate: "",
    });
    const f = await setup("028f");
    // a completed and a cancelled assignment are not moved: only active and upcoming ones follow
    const rows = await assignmentRows(f.id);
    await patch("position_candidate_assignments", rows[0].id, {
      status: "completed",
    });
    await patch("position_candidate_assignments", rows[1].id, {
      status: "cancelled",
    });
    out["a completed and a cancelled assignment stay as they were"] =
      await change(f, {
        startDate: "2098-02-02",
        endDate: "2098-09-30",
      });
    await pin(DIR, 5, "the assignments follow the dates", out);
  });

  it("the client can be changed: the name follows; a subcategory group is rewritten (a type dropped, a type added, the primary first)", async () => {
    const made = await makePosition("admin", "move");
    const moved = await put(
      "admin",
      made.id,
      positionBody(made.title, {
        positionCode: made.position_code,
        client: CLIENT.quebec,
      })
    );
    expect(moved.status).toBe(200);
    const sub = await makeSubcategory("admin", "grp");
    const groupId = sub.subcategory_group_id as string;
    const mapRows = (rows: any[]) =>
      rows.map((r) => ({
        type: r.subcategory_position,
        title: String(r.title).replace(/R8 grp \d+/, "R8 grp <n>"),
        primary: r.is_primary_subcategory,
        payrate: r.regular_pay_rate,
        bill: r.bill_rate,
        number: r.number_of_positions,
        sameIdAsBefore: undefined,
      }));
    const before = await groupRows(groupId);
    const beforeIds = new Map(
      before.map((r) => [r.subcategory_position, r.id])
    );
    const rewritten = await put(
      "admin",
      sub.id,
      subcategoryBody(String(sub.title).split(" - ")[0], {
        positionCode: sub.position_code,
        subcategoryPosition: ["Orientation", "Safety"],
        subcategoryPositionDetails: [
          {
            subcategoryPosition: "Orientation",
            payrateType: "Hourly",
            numberOfPositions: 3,
            regularPayRate: "17",
            premiumPayRate: "",
            markup: "70",
            billRate: "28.90",
          },
          {
            subcategoryPosition: "Safety",
            payrateType: "Hourly",
            numberOfPositions: 1,
            regularPayRate: "19",
            premiumPayRate: "",
            markup: "70",
            billRate: "32.30",
          },
        ],
      })
    );
    const after = await groupRows(groupId);
    await pin(DIR, 6, "client and group", {
      clientChanged: {
        status: moved.status,
        clientName: moved.json.position.client_name,
        client: moved.json.position.client === CLIENT.quebec,
      },
      group: {
        status: rewritten.status,
        answerTitle: String(rewritten.json?.position?.title).replace(
          /R8 grp \d+/,
          "R8 grp <n>"
        ),
        before: mapRows(before),
        after: mapRows(after),
        orientationKeptItsRow:
          after.find((r) => r.subcategory_position === "Orientation")?.id ===
          beforeIds.get("Orientation"),
        trainingRowGone: !after.some(
          (r) => r.subcategory_position === "Training"
        ),
      },
    });
  });

  it("an ordinary position can be turned into a subcategory one (no group is made); a column the form never sends is dropped (inbox 128)", async () => {
    const made = await makePosition("admin", "turn");
    const turned = await put(
      "admin",
      made.id,
      subcategoryBody(made.title, { positionCode: made.position_code })
    );
    const row = await positionRow(made.id);
    const forced = await makePosition("admin", "force");
    const named = await put(
      "admin",
      forced.id,
      positionBody(forced.title, {
        positionCode: forced.position_code,
        createdByUserId: STAFF.sales.id,
        assignedJobseekers: [jobseekerId("sin")],
      })
    );
    const bogus = await put(
      "admin",
      forced.id,
      positionBody(forced.title, {
        positionCode: forced.position_code,
        bogus: 1,
      })
    );
    const otherKeys = await put(
      "admin",
      forced.id,
      positionBody(forced.title, {
        positionCode: forced.position_code,
        isDraft: true,
        updatedAt: "2020-01-01T00:00:00Z",
        updatedByUserId: STAFF.sales.id,
        created_by_user_id: STAFF.sales.id,
        jobEmbedding: "not a vector",
        isPrimarySubcategory: true,
      })
    );
    const droppedRow = await positionRow(forced.id);
    // the body names the row's own key, the stamp and who is assigned (inbox 128)
    const keyed = await makePosition("admin", "key");
    const otherId = "00000000-0000-4000-8000-0000000000f4";
    const keyedAnswer = await put(
      "admin",
      keyed.id,
      positionBody(keyed.title, {
        positionCode: keyed.position_code,
        id: otherId,
        createdAt: "2020-01-01T00:00:00Z",
        assignedJobseekers: [jobseekerId("sin")],
      })
    );
    const keyedAfter = await positionRow(keyed.id);
    const keyedMoved = await positionRow(otherId);
    await pin(DIR, 7, "odd bodies", {
      namesTheKeyTheStampAndWhoIsAssigned: {
        status: keyedAnswer.status,
        theRowKeepsItsKey: keyedAfter !== null,
        aRowHasTheNewKey: keyedMoved !== null,
        createdAtKept:
          (keyedAfter ?? keyedMoved)?.created_at === keyed.created_at,
        assigned: (keyedAfter ?? keyedMoved)?.assigned_jobseekers,
      },
      turnedIntoSubcategory: {
        status: turned.status,
        stored: {
          is_subcategory: row.is_subcategory,
          subcategory_position: row.subcategory_position,
          subcategory_group_id: row.subcategory_group_id,
          is_primary_subcategory: row.is_primary_subcategory,
          title: String(row.title).replace(/R8 turn \d+/, "R8 turn <n>"),
          regular_pay_rate: row.regular_pay_rate,
        },
      },
      namedColumns: {
        withAColumnThatDoesNotExist: { status: bogus.status },
        theKeysOfOtherColumns: {
          status: otherKeys.status,
          isDraft: droppedRow.is_draft,
          updatedAtIsTheServers: !String(droppedRow.updated_at).startsWith(
            "2020-"
          ),
          lastEditorIsTheCaller:
            droppedRow.updated_by_user_id === STAFF.admin.id,
          jobEmbedding: droppedRow.job_embedding,
          isPrimarySubcategory: droppedRow.is_primary_subcategory,
        },
        theMakerAndWhoIsAssignedNamed: {
          status: named.status,
          assigned: (await positionRow(forced.id)).assigned_jobseekers,
        },
        makerAfter:
          (await positionRow(forced.id)).created_by_user_id === STAFF.admin.id,
      },
    });
  });

  it("the server logs the update with the names of the fields in the body, and the seeded rows are as they were", async () => {
    const before = await seededState();
    await sweepPositions();
    const made = await makePosition("admin", "log");
    await put(
      "recruiter_manager",
      made.id,
      positionBody(made.title, {
        positionCode: made.position_code,
        city: "Ottawa",
      })
    );
    const lines = await positionActivity();
    // the logger writes without waiting: compare as a set, not by arrival order
    expect(lines.map((l) => l.action_type).sort()).toEqual([
      "create_position",
      "update_position",
    ]);
    await pin(DIR, 8, "the activity line", {
      line: lines.find((l) => l.action_type === "update_position"),
    });
    expect(await seededState()).toEqual(before);
  });
});
