// API pins for DELETE /api/positions/:id (R-8, recorded on the code as it is, before the split).
//
// `authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"])` (the super admin is an admin): the same
// three roles the Delete Position button is shown to, so four of the eight staff accounts delete; the recruiter, the
// bookkeeper, the accountant manager, sales and a jobseeker get 403. The route does not look at what points at the
// position: its assignments go with it (the table cascades), a subcategory position takes its whole group, and the
// timesheets written for it keep their rows with `position_id` set to null (the foreign key says "set null").
//
// Writes only on positions this file makes (title "R8 ..."), removed in `beforeAll` and `afterAll`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  answerOfRun,
  assign,
  assignmentCount,
  BEYOND_SCREEN,
  call,
  DELETERS,
  jobseekerId,
  makePosition,
  makeSubcategory,
  NO_SUCH_ID,
  positionActivity,
  positionCount,
  positionRow,
  refusedWrites,
  groupRows,
  seededState,
  sweepPositions,
  assignmentRows,
} from "./position-helpers";
import {
  freshWeek,
  make as makeTimesheet,
  rowOf,
  sweep as sweepTimesheets,
} from "./timesheet-helpers";

const DIR = "api-positions-delete";
const del = (who: Parameters<typeof call>[0], id: string) =>
  call(who, `/api/positions/${id}`, { method: "DELETE" });
const sweep = async () => {
  await sweepTimesheets();
  await sweepPositions();
};
beforeAll(sweep);
afterAll(sweep);

describe("DELETE /api/positions/:id", () => {
  it("the three roles of the button (and the super admin) delete a position they did not make; the other staff accounts and a jobseeker are refused, nothing changes", async () => {
    const out: Record<string, unknown> = {};
    for (const role of DELETERS) {
      const made = await makePosition(
        role === "admin" ? "recruiter_manager" : "admin",
        "del"
      );
      const r = await del(role, made.id);
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      expect(await positionRow(made.id)).toBeNull();
      out[role] = {
        status: r.status,
        answer: {
          ...r.json,
          deletedId:
            r.json.deletedId === made.id ? "<the id>" : r.json.deletedId,
        },
      };
    }
    for (const role of DELETERS) expect(out[role], role).toEqual(out.admin);
    const target = await makePosition("admin", "keep");
    const refused = await refusedWrites(
      [...BEYOND_SCREEN, "jobseeker"],
      (who) => del(who, target.id),
      async () => (await positionRow(target.id)) !== null
    );
    await pin(DIR, 1, "deleted by each role of the button", {
      roles: [...DELETERS],
      ...(out.admin as object),
      refused,
      ...(await noTokenAnswers(`/api/positions/${target.id}`, {
        method: "DELETE",
      })),
    });
  });

  it("a position nobody has is a 404, something that is not an id too; the answer to a second delete is a 404", async () => {
    const made = await makePosition("admin", "twice");
    expect((await del("admin", made.id)).status).toBe(200);
    await pin(DIR, 2, "no such position", {
      "an id nobody has": answerOfRun(await del("admin", NO_SUCH_ID)),
      "not an id": answerOfRun(await del("admin", "not-an-id")),
      "the same position again": answerOfRun(await del("admin", made.id)),
    });
  });

  it("a subcategory position takes its whole group, whichever row is deleted", async () => {
    const first = await makeSubcategory("admin", "grp");
    const group = (await groupRows(first.subcategory_group_id)).map(
      (r) => r.id
    );
    expect(group.length).toBe(2);
    const second = group.find((id) => id !== first.id) as string;
    const r = await del("recruiter_manager", second);
    expect(r.status, r.text).toBe(200);
    await pin(DIR, 3, "a subcategory group", {
      status: r.status,
      rowsLeftInTheGroup: (await groupRows(first.subcategory_group_id)).length,
      theFirstRowIsGone: (await positionRow(first.id)) === null,
    });
  });

  it("its assignments go with it and nothing is sent; the timesheets written for it stay with no position", async () => {
    const made = await makePosition("admin", "kids", { numberOfPositions: 3 });
    for (const key of ["sin", "cash"] as const)
      expect(
        (await assign("admin", made.id, jobseekerId(key), { sendEmail: false }))
          .status
      ).toBe(200);
    const assignmentsBefore = await assignmentRows(made.id);
    expect(assignmentsBefore.length).toBe(2);
    const sheet = await makeTimesheet(
      "admin",
      "sin",
      { position_id: made.id },
      freshWeek()
    );
    expect(sheet.position_id).toBe(made.id);
    const total = await assignmentCount();
    const r = await del("admin", made.id);
    expect(r.status, r.text).toBe(200);
    const after = await rowOf(sheet.id);
    await pin(DIR, 4, "what points at a deleted position", {
      status: r.status,
      assignmentsBefore: assignmentsBefore.length,
      assignmentsLeftForIt: (await assignmentRows(made.id)).length,
      assignmentsInTheTable: [total, await assignmentCount()],
      timesheet: {
        stillThere: after !== null,
        positionId: after?.position_id,
        total_client_bill: after?.total_client_bill,
        total_jobseeker_pay: after?.total_jobseeker_pay,
      },
    });
  });

  it("the server logs the delete (high priority, with the position's code and client) and the seeded rows are as they were", async () => {
    const before = await seededState();
    await sweepPositions();
    const made = await makePosition("admin", "log");
    expect(await positionCount()).toBe(7);
    await del("recruiter_director", made.id);
    const lines = await positionActivity();
    expect(lines.map((l) => l.action_type)).toEqual([
      "create_position",
      "delete_position",
    ]);
    await pin(DIR, 5, "the activity line", { line: lines[1] });
    expect(await seededState()).toEqual(before);
  });
});
