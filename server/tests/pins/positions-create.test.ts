// API pins for POST /api/positions (R-8, recorded on the code as it is, before the split).
//
// `authorizeExactRoles` with the three roles the Create Position screen is offered to (admin, recruiter manager and
// recruiter director; the super admin is an admin): those four accounts create a position, the recruiter, the bookkeeper,
// the accountant manager, sales and a jobseeker get 403 and nothing is stored (since DEV-11, inbox 126). The body
// is the Create Position form's: required fields, dates, documents, the rates as text, the subcategory form (one row
// per type, the first row is the one answered). The answer is the first row stored; the table holds the same row.
//
// Writes only on positions this file makes (title "R8 ..."), removed in `beforeAll` and `afterAll`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAFF } from "../support/api";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  answerOfRun,
  BEYOND_SCREEN,
  Body,
  call,
  CLIENT,
  generic,
  groupRows,
  makePosition,
  NO_SUCH_ID,
  nextTitle,
  positionActivity,
  positionBody,
  positionCount,
  positionRow,
  refusedWrites,
  SCREEN_WRITERS,
  seededState,
  subcategoryBody,
  sweepPositions,
} from "./position-helpers";

const DIR = "api-positions-create";
const post = (who: Parameters<typeof call>[0], body: unknown) =>
  call(who, "/api/positions", { method: "POST", body });

beforeAll(sweepPositions);
afterAll(sweepPositions);

/** The answer's position and the stored row of one create, with the title and code made generic. */
async function stored(r: Awaited<ReturnType<typeof post>>) {
  const id = r.json?.position?.id as string | undefined;
  const row = id ? await positionRow(id) : null;
  const plain = (x: any) =>
    x && {
      ...generic(x),
      title: "<title>",
      position_code: x.position_code ? "<code>" : x.position_code,
    };
  return {
    status: r.status,
    message: r.json?.message,
    answer: plain(r.json?.position),
    row: plain(row),
  };
}

describe("POST /api/positions", () => {
  it("the roles of the screen (and the super admin) create a position the same way, the maker is the caller; the other staff accounts and a jobseeker are refused and nothing is stored", async () => {
    const out: Record<string, any> = {};
    for (const role of SCREEN_WRITERS) {
      const r = await post(role, positionBody(nextTitle("role")));
      expect(r.status, `${role}: ${r.text}`).toBe(201);
      const row = await positionRow(r.json.position.id);
      expect(row.created_by_user_id, role).toBe(STAFF[role].id);
      expect(row.updated_by_user_id, role).toBe(STAFF[role].id);
      out[role] = await stored(r);
    }
    for (const role of SCREEN_WRITERS)
      expect(out[role], role).toEqual(out.admin);
    const before = await positionCount();
    const refused = await refusedWrites(
      [...BEYOND_SCREEN, "jobseeker"],
      (who) => post(who, positionBody(nextTitle("refused"))),
      async () => (await positionCount()) === before
    );
    await pin(DIR, 1, "created by each staff role", {
      roles: [...SCREEN_WRITERS],
      ...out.admin,
      refused,
      ...(await noTokenAnswers("/api/positions", {
        method: "POST",
        body: positionBody("R8 no token"),
      })),
    });
  });

  it("what the form always sends is stored as sent: money as text, booleans, the dates, the client's name, the maker", async () => {
    const r = await post(
      "admin",
      positionBody(nextTitle("full"), {
        showOnJobPortal: true,
        stat: true,
        clientManager: "Test Recruiter Manager",
        salesManager: "Test Sales",
        positionNumber: "R8-N-1",
        regularPayRate: "20.50",
        premiumPayRate: "2.25",
        markup: "70.73",
        billRate: "35",
        overtimeEnabled: true,
        overtimeHours: "44",
        overtimeBillRate: "52.50",
        overtimePayRate: "30.75",
        assignedTo: "Test Recruiter",
        projCompDate: "2027-05-31",
        taskTime: "08:00 - 16:00",
        documentsRequired: {
          license: true,
          driverAbstract: true,
          tdgCertificate: false,
          sin: true,
          immigrationStatus: true,
          passport: false,
          cvor: false,
          resume: true,
          articlesOfIncorporation: false,
          directDeposit: true,
        },
      })
    );
    expect(r.status, r.text).toBe(201);
    await pin(DIR, 2, "every field of the form", await stored(r));
  });

  it("each required field, missing, empty, null, zero or false, is a 400 that names the first one missing; nothing is stored", async () => {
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
    const before = await positionCount();
    const out: Record<string, unknown> = {};
    for (const field of required) {
      const left = positionBody(nextTitle("req"));
      delete left[field];
      out[`${field} left out`] = answerOfRun(await post("admin", left));
      out[`${field} empty`] = answerOfRun(
        await post("admin", positionBody(nextTitle("req"), { [field]: "" }))
      );
    }
    out["numberOfPositions 0"] = answerOfRun(
      await post(
        "admin",
        positionBody(nextTitle("req"), { numberOfPositions: 0 })
      )
    );
    out["numberOfPositions null"] = answerOfRun(
      await post(
        "admin",
        positionBody(nextTitle("req"), { numberOfPositions: null })
      )
    );
    out["notes false"] = answerOfRun(
      await post("admin", positionBody(nextTitle("req"), { notes: false }))
    );
    out["two missing: the first in the route's order"] = answerOfRun(
      await post(
        "admin",
        positionBody(nextTitle("req"), { terms: "", description: "" })
      )
    );
    for (const k of Object.keys(out))
      expect((out[k] as any).status, k).toBe(400);
    expect(await positionCount()).toBe(before);
    await pin(DIR, 3, "required fields", out);
  });

  it("the dates: an end date on or before the start is a 400, no end date is fine, empty strings count as no date, a bad date is a 500", async () => {
    const make = (over: Body) =>
      post("admin", positionBody(nextTitle("date"), over));
    const out: Record<string, unknown> = {};
    out["end equals start"] = answerOfRun(
      await make({ startDate: "2027-02-01", endDate: "2027-02-01" })
    );
    out["end before start"] = answerOfRun(
      await make({ startDate: "2027-02-01", endDate: "2027-01-31" })
    );
    out["end one day after start"] = await stored(
      await make({ startDate: "2027-02-01", endDate: "2027-02-02" })
    );
    out["no end date"] = await stored(
      await make({ startDate: "2027-02-01", endDate: undefined })
    );
    out["an empty end date"] = await stored(
      await make({ startDate: "2027-02-01", endDate: "" })
    );
    out["an empty project completion date"] = await stored(
      await make({ projCompDate: "" })
    );
    out["a start date with a time"] = await stored(
      await make({ startDate: "2027-02-01T23:30:00Z", endDate: "2027-03-01" })
    );
    out["an empty start date"] = answerOfRun(await make({ startDate: "" }));
    out["a start date that is not a date"] = answerOfRun(
      await make({ startDate: "banana", endDate: undefined })
    );
    out["an end date that is not a date"] = answerOfRun(
      await make({ endDate: "banana" })
    );
    out["a start date in the past"] = await stored(
      await make({ startDate: "2020-01-06", endDate: "2020-02-03" })
    );
    await pin(DIR, 4, "dates", out);
  });

  it("the client: one nobody has and one that is not an id are a 404; the client's name is copied onto the position", async () => {
    const out: Record<string, unknown> = {
      "no such client": answerOfRun(
        await post(
          "admin",
          positionBody(nextTitle("cl"), { client: NO_SUCH_ID })
        )
      ),
      "not an id": answerOfRun(
        await post(
          "admin",
          positionBody(nextTitle("cl"), { client: "not-an-id" })
        )
      ),
    };
    for (const [name, id] of Object.entries(CLIENT)) {
      const r = await post(
        "admin",
        positionBody(nextTitle("cl"), { client: id })
      );
      expect(r.status, r.text).toBe(201);
      out[name] = { clientName: r.json.position.client_name };
    }
    await pin(DIR, 5, "the client", out);
  });

  it("documents required: none ticked is a 400 (a subcategory position needs none); a body with no documents at all too", async () => {
    const none = positionBody(nextTitle("doc"));
    none.documentsRequired = Object.fromEntries(
      Object.keys(none.documentsRequired as object).map((k) => [k, false])
    );
    const missing = positionBody(nextTitle("doc"));
    delete missing.documentsRequired;
    const out: Record<string, unknown> = {
      "none ticked": answerOfRun(await post("admin", none)),
      "no documentsRequired": answerOfRun(await post("admin", missing)),
      "one ticked, others left out": await stored(
        await post(
          "admin",
          positionBody(nextTitle("doc"), {
            documentsRequired: { passport: true },
          })
        )
      ),
      "a value that is not true": answerOfRun(
        await post(
          "admin",
          positionBody(nextTitle("doc"), { documentsRequired: { sin: "yes" } })
        )
      ),
    };
    await pin(DIR, 6, "documents required", out);
  });

  it("a subcategory position: one row per type in one group, the first is primary, the answer is the first; every refusal is a 400 that says why", async () => {
    const r = await post("admin", subcategoryBody(nextTitle("sub")));
    expect(r.status, r.text).toBe(201);
    const group = await groupRows(r.json.position.subcategory_group_id);
    expect(group.length).toBe(2);
    const bad = (over: Body) =>
      post("admin", subcategoryBody(nextTitle("sub"), over)).then(answerOfRun);
    const detail = (over: Body, i = 0) => {
      const rows = (
        subcategoryBody("x").subcategoryPositionDetails as any[]
      ).map((d) => ({ ...d }));
      rows[i] = { ...rows[i], ...over };
      return rows;
    };
    const errors: Record<string, unknown> = {
      "no labels": await bad({ subcategoryPosition: [] }),
      "labels not sent": await bad({ subcategoryPosition: undefined }),
      "one detail row too few": await bad({
        subcategoryPositionDetails: detail({}).slice(0, 1),
      }),
      "no detail rows": await bad({ subcategoryPositionDetails: undefined }),
      "a row with no label": await bad({
        subcategoryPositionDetails: detail({ subcategoryPosition: "" }),
      }),
      "the same label twice": await bad({
        subcategoryPosition: ["Training", "Training"],
        subcategoryPositionDetails: [detail({})[0], { ...detail({})[0] }],
      }),
      "a label with no row": await bad({
        subcategoryPositionDetails: detail({ subcategoryPosition: "Other" }),
      }),
      "no pay rate type": await bad({
        subcategoryPositionDetails: detail({ payrateType: "" }),
      }),
      "no number of positions": await bad({
        subcategoryPositionDetails: detail({ numberOfPositions: 0 }),
      }),
      "no regular pay rate": await bad({
        subcategoryPositionDetails: detail({ regularPayRate: " " }),
      }),
      "no bill rate": await bad({
        subcategoryPositionDetails: detail({ billRate: "" }),
      }),
    };
    for (const k of Object.keys(errors))
      expect((errors[k] as any).status, k).toBe(400);
    const spaced = await post(
      "admin",
      subcategoryBody(nextTitle("sub"), {
        subcategoryPosition: [" Training ", "Orientation"],
        subcategoryPositionDetails: detail({
          subcategoryPosition: " Training ",
        }),
      })
    );
    expect(spaced.status, spaced.text).toBe(201);
    await pin(DIR, 7, "a subcategory position", {
      answer: await stored(r),
      group: group.map((row) => ({
        ...generic(row),
        title: row.title.replace(/R8 sub \d+/, "R8 sub <n>"),
        position_code: "<code>",
      })),
      errors,
      "labels with spaces around": (
        await groupRows(spaced.json.position.subcategory_group_id)
      ).map((row) => ({
        subcategory_position: row.subcategory_position,
        title: row.title.replace(/R8 sub \d+/, "R8 sub <n>"),
        is_primary_subcategory: row.is_primary_subcategory,
      })),
    });
  });

  it("a position code twice is a 500; none is fine; a key the form never sends is dropped (inbox 128)", async () => {
    const code = "R8DUP01";
    const first = await post(
      "admin",
      positionBody(nextTitle("code"), { positionCode: code })
    );
    expect(first.status).toBe(201);
    const out: Record<string, unknown> = {
      "the same code twice": answerOfRun(
        await post(
          "admin",
          positionBody(nextTitle("code"), { positionCode: code })
        )
      ),
      "no code": await stored(
        await post(
          "admin",
          positionBody(nextTitle("code"), { positionCode: undefined })
        )
      ),
      "a code too long for the column": answerOfRun(
        await post(
          "admin",
          positionBody(nextTitle("code"), { positionCode: "R8TOOLONG01" })
        )
      ),
      "a field that is not a column is dropped": await (async () => {
        const r = await post(
          "admin",
          positionBody(nextTitle("code"), { bogus: 1 })
        );
        const row = await positionRow(r.json?.position?.id);
        return {
          status: r.status,
          message: r.json?.message,
          storedWithIt: row !== null && "bogus" in row,
        };
      })(),
      "every other column the form never sends is dropped": await (async () => {
        const other = "00000000-0000-4000-8000-0000000000f6";
        const r = await post(
          "admin",
          positionBody(nextTitle("code"), {
            isDraft: true,
            updatedAt: "2020-01-01T00:00:00Z",
            updatedByUserId: STAFF.sales.id,
            created_by_user_id: STAFF.sales.id,
            jobEmbedding: "not a vector",
            subcategoryGroupId: other,
            isPrimarySubcategory: true,
            lastUpdated: "2020-01-01T00:00:00Z",
          })
        );
        const row = await positionRow(r.json?.position?.id);
        return {
          status: r.status,
          isDraft: row?.is_draft,
          updatedAtIsTheServers: !String(row?.updated_at).startsWith("2020-"),
          makerAndLastEditorAreTheCaller: [
            row?.created_by_user_id,
            row?.updated_by_user_id,
          ].every((id) => id === STAFF.admin.id),
          jobEmbedding: row?.job_embedding,
          subcategoryGroupId: row?.subcategory_group_id,
          isPrimarySubcategory: row?.is_primary_subcategory,
        };
      })(),
      "a province of three letters": answerOfRun(
        await post(
          "admin",
          positionBody(nextTitle("code"), { province: "ONT" })
        )
      ),
    };
    // the body names columns the form never sends: an id, the maker, the stamp, who is assigned (all four are ignored)
    const forced = await post(
      "admin",
      positionBody(nextTitle("code"), {
        id: "00000000-0000-4000-8000-0000000000f1",
        createdByUserId: STAFF.sales.id,
        createdAt: "2020-01-01T00:00:00Z",
        assignedJobseekers: ["00000000-0000-4000-8000-000000000011"],
        clientName: "Another Name",
      })
    );
    out["the body names the id, the maker, the stamp and who is assigned"] = {
      status: forced.status,
      idIgnored:
        forced.json?.position?.id !== "00000000-0000-4000-8000-0000000000f1",
      makerIsTheCaller:
        forced.json?.position?.created_by_user_id === STAFF.admin.id,
      createdAtIgnored: !String(forced.json?.position?.created_at).startsWith(
        "2020-01-01"
      ),
      assigned: forced.json?.position?.assigned_jobseekers,
      clientName: forced.json?.position?.client_name,
    };
    await pin(DIR, 8, "codes and columns", out);
  });

  it("the server logs the create (who, what, for which client) and the seeded rows are as they were", async () => {
    const before = await seededState();
    await sweepPositions();
    const made = await makePosition("recruiter_manager", "log");
    const lines = await positionActivity();
    expect(lines.length).toBe(1);
    await pin(DIR, 9, "the activity line", {
      line: { ...lines[0], metadata: lines[0].metadata },
      positionIsTheOneMade: made.title === lines[0].primary_entity_name,
    });
    expect(await seededState()).toEqual(before);
  });
});
