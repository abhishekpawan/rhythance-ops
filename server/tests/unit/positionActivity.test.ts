// What the position and position draft write routes record in the activity log (services/position.activity.ts and
// positionDraft.activity.ts, moved out of the two route files by R-8s): the object each one builds from the request and
// from what the route stored in res.locals, every branch, with today's answers, the odd ones included (marked "odd").
// A case that changes here changes a line of the activity log: stop and ask. Nothing here reaches Supabase; the request
// and response are plain stand-ins.
import { describe, expect, it } from "vitest";
import {
  assignJobseekerActivity,
  createPositionActivity,
  deletePositionActivity,
  removeJobseekerActivity,
  updatePositionActivity,
} from "../../src/services/position.activity.js";
import {
  createPositionDraftActivity,
  deletePositionDraftActivity,
  updatePositionDraftActivity,
} from "../../src/services/positionDraft.activity.js";

const req = (parts: { body?: any; params?: any; query?: any } = {}) =>
  ({ body: {}, params: {}, query: {}, ...parts }) as any;
const res = (locals: Record<string, any> = {}) => ({ locals }) as any;

describe("createPositionActivity", () => {
  it("names the position, the client and the first row stored", () => {
    const out = createPositionActivity(
      req({
        body: {
          title: "Forklift",
          client: "c1",
          startDate: "2026-06-10",
          employmentTerm: "Permanent",
          employmentType: "Full-time",
          numberOfPositions: 3,
          regularPayRate: "20",
          billRate: "30",
          city: "Toronto",
          province: "ON",
        },
      }),
      res({
        newPosition: { id: "p1", position_code: "AP-001" },
        clientName: "Apex",
      })
    );
    expect(out).toEqual({
      actionType: "create_position",
      actionVerb: "created",
      primaryEntityType: "position",
      primaryEntityId: "p1",
      primaryEntityName: "Forklift",
      secondaryEntityType: "client",
      secondaryEntityId: "c1",
      secondaryEntityName: "Apex",
      displayMessage: 'Created position "Forklift" for client "Apex"',
      category: "position_management",
      priority: "normal",
      metadata: {
        positionCode: "AP-001",
        startDate: "2026-06-10",
        employmentTerm: "Permanent",
        employmentType: "Full-time",
        numberOfPositions: 3,
        regularPayRate: "20",
        billRate: "30",
        location: "Toronto, ON",
      },
    });
  });
  it("odd: with nothing stored and nothing sent, the text says 'undefined'", () => {
    const out = createPositionActivity(req(), res());
    expect(out.displayMessage).toBe(
      'Created position "undefined" for client "undefined"'
    );
    expect(out.primaryEntityId).toBeUndefined();
    expect(out.metadata?.location).toBe("undefined, undefined");
  });
});

describe("updatePositionActivity", () => {
  it("takes the id from the address, the code from the updated row, and lists the fields sent without clientName", () => {
    const out = updatePositionActivity(
      req({
        params: { id: "p9" },
        body: {
          title: "Forklift",
          client: "c1",
          clientName: "Apex",
          city: "Ottawa",
          province: "ON",
          billRate: "31",
        },
      }),
      res({ updatedPosition: { position_code: "AP-002" }, clientName: "Apex" })
    );
    expect(out.actionType).toBe("update_position");
    expect(out.actionVerb).toBe("updated");
    expect(out.primaryEntityId).toBe("p9");
    expect(out.displayMessage).toBe(
      'Updated position "Forklift" for client "Apex"'
    );
    expect(out.priority).toBe("normal");
    expect(out.metadata?.positionCode).toBe("AP-002");
    expect(out.metadata?.location).toBe("Ottawa, ON");
    expect(out.metadata?.updatedFields).toEqual([
      "title",
      "client",
      "city",
      "province",
      "billRate",
    ]);
  });
  it("odd: without an updated row there is no code, and an empty body lists no field", () => {
    const out = updatePositionActivity(req({ params: { id: "p9" } }), res());
    expect(out.metadata?.positionCode).toBeUndefined();
    expect(out.metadata?.updatedFields).toEqual([]);
  });
});

describe("deletePositionActivity", () => {
  const stored = {
    title: "Forklift",
    client: "c1",
    client_name: "Apex",
    position_code: "AP-001",
    start_date: "2026-06-10",
    employment_term: "Permanent",
    employment_type: "Full-time",
    number_of_positions: 3,
    city: "Toronto",
    province: "ON",
  };
  it("reads everything from the row the route stored before deleting", () => {
    const out = deletePositionActivity(
      req({ params: { id: "p1" } }),
      res({ deletedPosition: stored })
    );
    expect(out).toEqual({
      actionType: "delete_position",
      actionVerb: "deleted",
      primaryEntityType: "position",
      primaryEntityId: "p1",
      primaryEntityName: "Forklift",
      secondaryEntityType: "client",
      secondaryEntityId: "c1",
      secondaryEntityName: "Apex",
      displayMessage: 'Deleted position "Forklift"',
      category: "position_management",
      priority: "high",
      metadata: {
        positionCode: "AP-001",
        clientName: "Apex",
        startDate: "2026-06-10",
        employmentTerm: "Permanent",
        employmentType: "Full-time",
        numberOfPositions: 3,
        location: "Toronto, ON",
      },
    });
  });
  it("without a stored row: the id stands in for the title and there is no location", () => {
    const out = deletePositionActivity(req({ params: { id: "p1" } }), res());
    expect(out.primaryEntityName).toBe("Position ID: p1");
    expect(out.displayMessage).toBe('Deleted position "p1"');
    expect(out.metadata?.location).toBeNull();
    expect(out.secondaryEntityId).toBeUndefined();
  });
});

describe("assignJobseekerActivity", () => {
  const request = (sendEmail?: unknown) =>
    req({
      params: { id: "p1" },
      body: {
        candidateId: "u1",
        startDate: "2026-06-10",
        endDate: "2026-07-10",
        sendEmail,
      },
    });
  const locals = {
    candidateName: "Nora North",
    positionTitle: "Forklift",
    clientId: "c1",
    clientName: "Apex",
    newAssignment: { id: "a1" },
    positionCode: "AP-001",
    totalAssigned: 2,
  };
  it("names the jobseeker, the position and the client", () => {
    expect(assignJobseekerActivity(request(), res(locals))).toEqual({
      actionType: "assign_jobseeker",
      actionVerb: "assigned",
      primaryEntityType: "jobseeker",
      primaryEntityId: "u1",
      primaryEntityName: "Nora North",
      secondaryEntityType: "position",
      secondaryEntityId: "p1",
      secondaryEntityName: "Forklift",
      tertiaryEntityType: "client",
      tertiaryEntityId: "c1",
      tertiaryEntityName: "Apex",
      displayMessage: 'Assigned candidate "Nora North" to position "Forklift"',
      category: "position_management",
      priority: "normal",
      status: "active",
      metadata: {
        startDate: "2026-06-10",
        endDate: "2026-07-10",
        assignmentId: "a1",
        positionCode: "AP-001",
        totalAssignedCandidates: 2,
        sendEmail: true,
      },
    });
  });
  it("without a name found, the candidate id stands in for it", () => {
    const out = assignJobseekerActivity(request(), res({ positionTitle: "F" }));
    expect(out.primaryEntityName).toBe("Candidate ID: u1");
    expect(out.displayMessage).toBe('Assigned candidate "u1" to position "F"');
  });
  it("sendEmail is false only for false and 'false'", () => {
    for (const [value, expected] of [
      [false, false],
      ["false", false],
      [undefined, true],
      [true, true],
      ["true", true],
    ] as const) {
      expect(
        assignJobseekerActivity(request(value), res(locals)).metadata
          ?.sendEmail,
        String(value)
      ).toBe(expected);
    }
  });
  it("odd: 0, '0' and 'no' still count as send (the removal route treats 0 and '0' as no)", () => {
    for (const value of [0, "0", "no", null]) {
      expect(
        assignJobseekerActivity(request(value), res(locals)).metadata
          ?.sendEmail,
        String(value)
      ).toBe(true);
    }
  });
});

describe("removeJobseekerActivity", () => {
  const locals = {
    candidateName: "Nora North",
    positionTitle: "Forklift",
    clientId: "c1",
    clientName: "Apex",
    removedAssignmentId: "a1",
    positionCode: "AP-001",
    remainingAssigned: 1,
  };
  const request = (parts: { query?: any; body?: any } = {}) =>
    req({ params: { id: "p1", candidateId: "u1" }, ...parts });
  it("names the jobseeker, the position and the client", () => {
    expect(removeJobseekerActivity(request(), res(locals))).toEqual({
      actionType: "remove_jobseeker",
      actionVerb: "removed",
      primaryEntityType: "jobseeker",
      primaryEntityId: "u1",
      primaryEntityName: "Nora North",
      secondaryEntityType: "position",
      secondaryEntityId: "p1",
      secondaryEntityName: "Forklift",
      tertiaryEntityType: "client",
      tertiaryEntityId: "c1",
      tertiaryEntityName: "Apex",
      displayMessage: 'Removed candidate "Nora North" from position "Forklift"',
      category: "position_management",
      priority: "normal",
      status: "removed",
      metadata: {
        removedAssignmentId: "a1",
        positionCode: "AP-001",
        remainingAssigned: 1,
        sendEmail: true,
      },
    });
  });
  it("sendEmail is false for false, 'false', 0 and '0', and true for anything else", () => {
    for (const [value, expected] of [
      [false, false],
      ["false", false],
      [0, false],
      ["0", false],
      ["no", true],
      ["true", true],
      ["", true],
      [null, true],
    ] as const) {
      expect(
        removeJobseekerActivity(
          request({ query: { sendEmail: value } }),
          res(locals)
        ).metadata?.sendEmail,
        String(value)
      ).toBe(expected);
    }
  });
  it("reads the query first and the body only when the query has no sendEmail", () => {
    const fromBody = removeJobseekerActivity(
      request({ body: { sendEmail: false } }),
      res(locals)
    );
    expect(fromBody.metadata?.sendEmail).toBe(false);
    const queryWins = removeJobseekerActivity(
      request({ query: { sendEmail: "true" }, body: { sendEmail: false } }),
      res(locals)
    );
    expect(queryWins.metadata?.sendEmail).toBe(true);
  });
  it("with neither a query nor a body: send", () => {
    const noBody = {
      params: { id: "p1", candidateId: "u1" },
      query: {},
    } as any;
    expect(
      removeJobseekerActivity(noBody, res(locals)).metadata?.sendEmail
    ).toBe(true);
  });
});

describe("createPositionDraftActivity and updatePositionDraftActivity", () => {
  const body = {
    title: "Body title",
    client: "c-body",
    positionCode: "B-1",
    startDate: "2026-06-10",
    employmentTerm: "Permanent",
    employmentType: "Full-time",
    numberOfPositions: 2,
    city: "Toronto",
    province: "ON",
  };
  const saved = {
    title: "Saved title",
    client: "c-saved",
    positionCode: "S-1",
    startDate: "2026-07-01",
    employmentTerm: "Contract",
    employmentType: "Part-time",
    numberOfPositions: 5,
    city: "Ottawa",
    province: "QC",
  };
  it("create: what the route stored wins over the body", () => {
    const out = createPositionDraftActivity(
      req({ body }),
      res({ draftData: saved, savedDraft: { id: "d1" }, clientName: "Apex" })
    );
    expect(out).toEqual({
      actionType: "create_position_draft",
      actionVerb: "created",
      primaryEntityType: "position_draft",
      primaryEntityId: "d1",
      primaryEntityName: "Saved title",
      secondaryEntityType: "client",
      secondaryEntityId: "c-saved",
      secondaryEntityName: "Apex",
      displayMessage: 'Created position draft "Saved title" for client "Apex"',
      category: "position_management",
      priority: "normal",
      metadata: {
        positionCode: "S-1",
        startDate: "2026-07-01",
        employmentTerm: "Contract",
        employmentType: "Part-time",
        numberOfPositions: 5,
        location: "Ottawa, QC",
        isDraft: true,
      },
    });
  });
  it("update: same, with the id from the address", () => {
    const out = updatePositionDraftActivity(
      req({ params: { id: "d9" }, body }),
      res({ draftData: saved, clientName: "Apex" })
    );
    expect(out.actionType).toBe("update_position_draft");
    expect(out.actionVerb).toBe("updated");
    expect(out.primaryEntityId).toBe("d9");
    expect(out.displayMessage).toBe(
      'Updated position draft "Saved title" for client "Apex"'
    );
    expect(out.metadata?.isDraft).toBe(true);
  });
  it("the body fills in what was not stored", () => {
    for (const fn of [
      createPositionDraftActivity,
      updatePositionDraftActivity,
    ]) {
      const out = fn(req({ body }), res({ draftData: {} }));
      expect(out.primaryEntityName).toBe("Body title");
      expect(out.secondaryEntityId).toBe("c-body");
      expect(out.metadata).toMatchObject({
        positionCode: "B-1",
        startDate: "2026-06-10",
        numberOfPositions: 2,
        location: "Toronto, ON",
      });
    }
  });
  it("an empty draft: 'Untitled Position Draft', no client, no location, no 'for client' part", () => {
    for (const fn of [
      createPositionDraftActivity,
      updatePositionDraftActivity,
    ]) {
      const out = fn(req(), res());
      expect(out.primaryEntityName).toBe("Untitled Position Draft");
      expect(out.secondaryEntityType).toBeUndefined();
      expect(out.displayMessage).toMatch(
        /^(Created|Updated) position draft "Untitled Position Draft"$/
      );
      expect(out.metadata?.location).toBeNull();
    }
  });
  it("odd: the location needs a city and a province from the same place to be written; one alone gives null", () => {
    const cityOnly = createPositionDraftActivity(
      req({ body: { city: "Toronto" } }),
      res()
    );
    expect(cityOnly.metadata?.location).toBeNull();
  });
  it("odd: the location can mix the stored city with the body's province", () => {
    const out = createPositionDraftActivity(
      req({ body: { city: "Toronto", province: "ON" } }),
      res({ draftData: { city: "Ottawa" } })
    );
    expect(out.metadata?.location).toBe("Ottawa, ON");
  });
});

describe("deletePositionDraftActivity", () => {
  it("reads everything from the draft the route stored before deleting", () => {
    const out = deletePositionDraftActivity(
      req({ params: { id: "d1" } }),
      res({
        deletedDraft: {
          title: "Draft title",
          client: "c1",
          client_name: "Apex",
          position_code: "AP-001",
          start_date: "2026-06-10",
          employment_term: "Permanent",
          employment_type: "Full-time",
          number_of_positions: 3,
          city: "Toronto",
          province: "ON",
        },
      })
    );
    expect(out).toEqual({
      actionType: "delete_position_draft",
      actionVerb: "deleted",
      primaryEntityType: "position_draft",
      primaryEntityId: "d1",
      primaryEntityName: "Draft title",
      secondaryEntityType: "client",
      secondaryEntityId: "c1",
      secondaryEntityName: "Apex",
      displayMessage: 'Deleted position draft "Draft title" for client "Apex"',
      category: "position_management",
      priority: "normal",
      metadata: {
        positionCode: "AP-001",
        startDate: "2026-06-10",
        employmentTerm: "Permanent",
        employmentType: "Full-time",
        numberOfPositions: 3,
        location: "Toronto, ON",
        isDraft: true,
      },
    });
  });
  it("without a stored draft: the id stands in for the title, no client, no location", () => {
    const out = deletePositionDraftActivity(
      req({ params: { id: "d1" } }),
      res()
    );
    expect(out.primaryEntityName).toBe("Position Draft ID: d1");
    expect(out.secondaryEntityType).toBeUndefined();
    expect(out.displayMessage).toBe('Deleted position draft "d1"');
    expect(out.metadata?.location).toBeNull();
  });
  it("a draft with no client name has no 'for client' part and no client entity", () => {
    const out = deletePositionDraftActivity(
      req({ params: { id: "d1" } }),
      res({ deletedDraft: { title: "T", client: "c1", city: "Toronto" } })
    );
    expect(out.secondaryEntityType).toBeUndefined();
    expect(out.secondaryEntityId).toBe("c1");
    expect(out.displayMessage).toBe('Deleted position draft "T"');
    expect(out.metadata?.location).toBeNull();
  });
});
