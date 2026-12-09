// Helpers for the R-8 position pins (tests/pins/positions-*.test.ts, position-drafts-*.test.ts): the eleven endpoints of
// server/src/routes/positions.ts and the five of positionDrafts.ts, asked as the eight staff accounts and a jobseeker.
//
// Who may call what, worked out from the route files (every line is checked by a pin):
//   the reads (GET /, /client/:id, /:id, /generate-code/:id, /:id/assignments and the five draft routes):
//     `authorizeRoles(["admin", "recruiter"])`, so all eight staff accounts (every internal role counts as
//     "recruiter"); a jobseeker gets 403.
//   POST /, PUT /:id, POST /draft and PUT /draft/:id, since DEV-11 (inbox 126): `authorizeExactRoles` with the three
//     roles the screens offer Create / Edit Position and Draft Positions to (admin, recruiter_manager and
//     recruiter_director; the super admin is an admin; client/src/constants/accessControl.ts, POSITION_CREATE_ROLES), so
//     four of the eight staff accounts; the recruiter, the bookkeeper, the accountant manager, sales and a jobseeker get
//     403. DELETE /draft/:id and the draft reads are as they were (the maker's, any staff account).
//   DELETE /:id and DELETE /:id/assign/:candidateId: `authorizeExactRoles(["admin", "recruiter_manager",
//     "recruiter_director"])` (the super admin is an admin): the other four staff accounts and a jobseeker get 403.
//   POST /:id/assign: `authorizeExactRoles(["admin", "recruiter", "recruiter_manager", "recruiter_director"])`: the
//     bookkeeper, the accountant manager, sales and a jobseeker get 403.
//   GET /candidate/:candidateId/assignments: `authorizeRoles(["admin", "recruiter", "jobseeker"])`: every account, and
//     nothing checks whose id the jobseeker asks for (inbox 127, security).
//
// Writes only on rows this module makes: positions whose title starts with "R8 " (or whose notes start with "R8-PIN"),
// and drafts and assignments they make. `sweepPositions` removes them, what the server logged for them and the
// last-activity dates their inserts moved. The seeded positions, drafts and assignments are never written
// (`seededState` proves it).
import { expect } from "vitest";
import {
  JOBSEEKERS,
  STAFF,
  stack,
  supabase,
  staffEmails,
} from "../support/api";
import { putBackPositionWrites } from "../support/put-back.mjs";
import { settle } from "./module-helpers";
import {
  answerOfRun,
  call,
  emailsSent,
  mailOf,
  newEmails,
  POSITION,
  stampless,
  type Who,
} from "./timesheet-helpers";

export {
  answerOfRun,
  call,
  emailsSent,
  mailOf,
  newEmails,
  POSITION,
  settle,
  stampless,
  staffEmails,
  type Who,
};

const uid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const CLIENT = {
  northwind: uid(21), // short code NW, Ontario
  quebec: uid(22), // QL
  pacific: uid(23), // PW
  prairie: uid(24), // PF, USD
} as const;
/** The seeded drafts (tests/seed/data.sql). */
export const DRAFT = {
  recruiter: uid(3001), // made by the recruiter, Pacific client, start date set
  manager: uid(3002), // made by the recruiter manager, no client, almost empty
  admin: uid(3003), // made by the admin, Northwind client
} as const;
/** The seeded assignments: position 31 has three, 32 one, 34 one, 35 one, 36 one completed. */
export const ASSIGNMENT = Array.from({ length: 7 }, (_, i) => uid(71 + i));
export const NO_SUCH_ID = "00000000-0000-4000-8000-0000000000ee";
export const NOTE = "R8-PIN";

/** Who the screens offer Create / Edit Position, Draft Positions and Delete Position to (the super admin is an admin). */
export const SCREEN_WRITERS = [
  "admin",
  "superadmin",
  "recruiter_manager",
  "recruiter_director",
] as const;
/** The staff accounts the screens do not offer them to, and whom the server refuses to create, change and save drafts. */
export const BEYOND_SCREEN = [
  "recruiter",
  "bookkeeper",
  "accountant_manager",
  "sales",
] as const;
export const ALL_STAFF = [...SCREEN_WRITERS, ...BEYOND_SCREEN] as const;
/** Who may assign a jobseeker to a position, and who may not. */
export const ASSIGNERS = [
  "admin",
  "superadmin",
  "recruiter",
  "recruiter_manager",
  "recruiter_director",
] as const;
export const NOT_ASSIGNERS = [
  "bookkeeper",
  "accountant_manager",
  "sales",
] as const;
/** Who may delete a position and remove a jobseeker from it, and who may not. */
export const DELETERS = [
  "admin",
  "superadmin",
  "recruiter_manager",
  "recruiter_director",
] as const;
export const NOT_DELETERS = [
  "recruiter",
  "bookkeeper",
  "accountant_manager",
  "sales",
] as const;

export interface Body {
  [k: string]: unknown;
}

// ---- bodies ----------------------------------------------------------------------------------------------------------

let titleCounter = 0;
let codeCounter = 0;
/** A title nobody else in the run uses, e.g. "R8 a 001". */
export const nextTitle = (tag: string) =>
  `R8 ${tag} ${String(++titleCounter).padStart(3, "0")}`;
/** A position code no client short code makes (the generator reads "NW001"-style codes only): "R8P001". */
export const nextCode = () => `R8P${String(++codeCounter).padStart(3, "0")}`;

/**
 * What the Create Position form sends for an ordinary position: every required field and the optional ones the form
 * always carries (the booleans, the two empty rate fields), written by hand. A case overrides what it needs.
 */
export function positionBody(title: string, over: Body = {}): Body {
  return {
    client: CLIENT.northwind,
    title,
    positionCode: nextCode(),
    startDate: "2027-01-04",
    endDate: "2027-06-30",
    showOnJobPortal: false,
    stat: false,
    isSubcategory: false,
    description: "R8 pin position. Synthetic.",
    streetAddress: "8 Pin Street",
    city: "Toronto",
    province: "ON",
    postalCode: "M5V 0A8",
    employmentTerm: "Temporary",
    employmentType: "Full-time",
    positionCategory: "Warehouse",
    experience: "None",
    documentsRequired: {
      license: false,
      driverAbstract: false,
      tdgCertificate: false,
      sin: true,
      immigrationStatus: false,
      passport: false,
      cvor: false,
      resume: false,
      articlesOfIncorporation: false,
      directDeposit: false,
    },
    payrateType: "Hourly",
    numberOfPositions: 2,
    regularPayRate: "20",
    premiumPayRate: "",
    markup: "75",
    billRate: "35",
    overtimeEnabled: false,
    overtimeHours: "",
    overtimeBillRate: "",
    overtimePayRate: "",
    preferredPaymentMethod: "Direct Deposit",
    terms: "Net 30",
    notes: NOTE,
    ...over,
  };
}

/** The body of a subcategory (invoicing-only) position: two types, each with its own rates. */
export function subcategoryBody(title: string, over: Body = {}): Body {
  return positionBody(title, {
    isSubcategory: true,
    subcategoryPosition: ["Training", "Orientation"],
    subcategoryPositionDetails: [
      {
        subcategoryPosition: "Training",
        payrateType: "Hourly",
        numberOfPositions: 1,
        regularPayRate: "18",
        premiumPayRate: "",
        markup: "75",
        billRate: "31.50",
      },
      {
        subcategoryPosition: "Orientation",
        payrateType: "Hourly",
        numberOfPositions: 2,
        regularPayRate: "16",
        premiumPayRate: "1.5",
        markup: "75",
        billRate: "28",
      },
    ],
    ...over,
  });
}

// ---- making and reading rows -----------------------------------------------------------------------------------------

/** Makes a position through the API and returns the answer's position (fails the test when it is not created). */
export async function makePosition(
  who: Who,
  tag: string,
  over: Body = {}
): Promise<Record<string, any>> {
  const r = await call(who, "/api/positions", {
    method: "POST",
    body: positionBody(nextTitle(tag), over),
  });
  expect(r.status, r.text).toBe(201);
  return r.json.position;
}

/** The first of the group's rows (the primary one) of a subcategory position made through the API. */
export async function makeSubcategory(who: Who, tag: string, over: Body = {}) {
  const r = await call(who, "/api/positions", {
    method: "POST",
    body: subcategoryBody(nextTitle(tag), over),
  });
  expect(r.status, r.text).toBe(201);
  return r.json.position as Record<string, any>;
}

/**
 * Makes a draft through the API and returns the answer's draft. An account the server no longer lets save a draft (the
 * recruiter, bookkeeper, accountant manager and sales, inbox 126) is given a draft they "made" in the table itself, as
 * the ones they saved before the change are: what is pinned about reading and deleting a draft is the maker's.
 */
export async function makeDraft(who: Who, tag: string, over: Body = {}) {
  if ((BEYOND_SCREEN as readonly string[]).includes(who)) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const maker = STAFF[who as keyof typeof STAFF].id;
    const r = await rest("position_drafts", "POST", {
      id,
      title: nextTitle(tag),
      notes: NOTE,
      ...over,
      is_draft: true,
      created_by_user_id: maker,
      updated_by_user_id: maker,
      created_at: now,
      updated_at: now,
      last_updated: now,
    });
    expect(r.status, r.text).toBeLessThan(300);
    return (await draftRow(id)) as Record<string, any>;
  }
  const r = await call(who, "/api/positions/draft", {
    method: "POST",
    body: { title: nextTitle(tag), notes: NOTE, ...over },
  });
  expect(r.status, r.text).toBe(201);
  return r.json.draft as Record<string, any>;
}

/** Assigns a jobseeker (by user id) to a position as `who`; returns the reply. */
export const assign = (
  who: Who,
  positionId: string,
  candidateId: string,
  over: Body = {}
) =>
  call(who, `/api/positions/${positionId}/assign`, {
    method: "POST",
    // far in the future: the server answering is the one with the real clock (its e-mail is the one a test can read), so
    // an assignment that starts today or soon would be "active" or "upcoming" depending on the day the tests run
    body: {
      candidateId,
      startDate: "2098-01-05",
      endDate: "2098-06-30",
      ...over,
    },
  });

export const jobseekerId = (key: keyof typeof JOBSEEKERS) => JOBSEEKERS[key].id;

const serviceKey = () => stack().serviceKey;
const rest = (path: string, method = "GET", body?: unknown) =>
  supabase(`/rest/v1/${path}`, {
    token: serviceKey(),
    key: serviceKey(),
    method,
    body,
  });

export async function positionRow(id: string) {
  const r = await rest(`positions?id=eq.${id}&select=*`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[])[0] ?? null;
}

/** Every row of a subcategory group, primary first. */
export async function groupRows(groupId: string) {
  const r = await rest(
    `positions?subcategory_group_id=eq.${groupId}&select=*&order=is_primary_subcategory.desc,subcategory_position.asc`
  );
  expect(r.status, r.text).toBe(200);
  return r.json as any[];
}

export async function positionCount() {
  const r = await rest(`positions?select=id`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[]).length;
}

export async function draftRow(id: string) {
  const r = await rest(`position_drafts?id=eq.${id}&select=*`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[])[0] ?? null;
}

export async function draftCount() {
  const r = await rest(`position_drafts?select=id`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[]).length;
}

export async function assignmentRows(positionId: string) {
  const r = await rest(
    `position_candidate_assignments?position_id=eq.${positionId}&select=*&order=created_at.asc,id.asc`
  );
  expect(r.status, r.text).toBe(200);
  return r.json as any[];
}

export async function assignmentCount() {
  const r = await rest(`position_candidate_assignments?select=id`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[]).length;
}

/** Writes columns of a row straight into a table (to hold a state the API cannot make, e.g. an assignment in the past). */
export async function patch(table: string, id: string, fields: Body) {
  const r = await rest(`${table}?id=eq.${id}`, "PATCH", fields);
  expect(r.status, r.text).toBeLessThan(300);
}

/** What the server logged for positions, assignments and drafts, oldest first (the seed's own line is left out). */
export async function positionActivity() {
  await new Promise((r) => setTimeout(r, 800));
  const r = await rest(
    `recent_activities?id=neq.${uid(91)}&or=(action_type.like.*_position,action_type.like.*_position_draft,action_type.eq.assign_jobseeker,action_type.eq.remove_jobseeker)&select=action_type,action_verb,display_message,primary_entity_type,primary_entity_id,primary_entity_name,secondary_entity_type,secondary_entity_id,secondary_entity_name,tertiary_entity_type,tertiary_entity_name,category,priority,status,metadata,actor_id,actor_name&order=created_at.asc`
  );
  expect(r.status, r.text).toBe(200);
  return JSON.parse(
    JSON.stringify(
      (r.json as any[]).map((a) => ({
        ...a,
        primary_entity_id: a.primary_entity_id ? "<id>" : a.primary_entity_id,
        secondary_entity_id: a.secondary_entity_id
          ? "<id>"
          : a.secondary_entity_id,
        tertiary_entity_id: undefined,
        actor_id: a.actor_id ? "<who>" : a.actor_id,
      }))
    )
      // the counters in the titles and codes this file's tests make are not part of what the server logged
      .replace(/R8 ([a-z0-9]+) \d{3}/g, "R8 $1 <n>")
      .replace(/R8P\d{3}/g, "R8P<n>")
  ) as any[];
}

/** Sets the embeddings the matching function reads, so it has something to rank (the test database has no embedding queue). */
export function vectorOf(seed: number) {
  // 1536 numbers; two different seeds point in different directions, so the ranking is fixed
  return `[${Array.from({ length: 1536 }, (_, i) => (i % 7 === seed % 7 ? 1 : 0.001 * (seed + 1))).join(",")}]`;
}

// ---- clean-up ---------------------------------------------------------------------------------------------------------

/**
 * Puts the database back after a pin wrote: removes every position, assignment and draft that is not one the seed made
 * (the seeded positions' own `assigned_jobseekers` goes back to what the seed holds), what the server logged for them
 * and the last-activity dates (`support/put-back.mjs`). The server logs a write after it has answered, so this waits a
 * moment first for the last of those rows to arrive.
 */
export async function sweepPositions() {
  await new Promise((r) => setTimeout(r, 600));
  putBackPositionWrites(stack().dbUrl);
}

// ---- storing an answer ------------------------------------------------------------------------------------------------

/**
 * A stored position (or draft) row, or the position an answer holds, with what differs between runs and between the
 * accounts that made it replaced: the id, the group id, who made and changed it and the stamps.
 */
export function generic(row: Record<string, any> | null | undefined) {
  if (!row) return row;
  const out: Record<string, any> = { ...row };
  if ("id" in out) out.id = "<id>";
  for (const k of ["subcategory_group_id", "subcategoryGroupId"])
    if (k in out && out[k] != null) out[k] = "<group>";
  for (const k of [
    "created_by_user_id",
    "updated_by_user_id",
    "createdByUserId",
    "updatedByUserId",
    "userId",
  ])
    if (k in out && out[k] != null) out[k] = "<who>";
  for (const k of ["assigned_jobseekers", "assignedJobseekers"])
    if (Array.isArray(out[k])) out[k] = [...out[k]].sort();
  return settle(stampless(out)) as any;
}

/**
 * A body put into a fixed order where the database leaves it open: the ids of `assignedJobseekers` (the server lists
 * them in the order the table gives the assignments) and list rows with the same `createdAt` / `created_at` (put by id;
 * the list's own order, newest first, is kept for rows that differ). Done before the stamps are replaced.
 */
export function tidy(body: any): any {
  const sorted = JSON.parse(
    JSON.stringify(body ?? null, (k, v) =>
      (k === "assignedJobseekers" || k === "assigned_jobseekers") &&
      Array.isArray(v)
        ? [...v].sort()
        : v
    )
  );
  for (const list of ["positions", "assignments", "candidates", "drafts"]) {
    const rows = sorted?.[list];
    if (!Array.isArray(rows)) continue;
    const at = (r: any) => r.createdAt ?? r.created_at;
    const out: any[] = [];
    for (let i = 0; i < rows.length;) {
      let j = i;
      while (j < rows.length && at(rows[j]) === at(rows[i])) j++;
      out.push(
        ...rows
          .slice(i, j)
          .sort((a: any, b: any) => (String(a.id) < String(b.id) ? -1 : 1))
      );
      i = j;
    }
    sorted[list] = out;
  }
  return sorted;
}

/** One request as `who`, stored the way the pins store an answer: the body in a fixed order, every stamp replaced. */
export async function ask(
  path: string,
  who: Who | "anon" | "bad" = "admin",
  opts: { method?: string; body?: unknown; fixedClock?: boolean } = {}
) {
  const r = await call(who, path, { fixedClock: true, ...opts });
  return stampless({ status: r.status, answer: tidy(r.json ?? r.text) });
}

/** The same read as every staff account must give one answer: returns it once with the roles that were compared. */
export async function sameForAllStaff(
  path: string,
  opts: { fixedClock?: boolean } = { fixedClock: true }
) {
  const out = async (who: Who) => {
    const r = await call(who, path, opts);
    return { status: r.status, answer: stampless(tidy(r.json ?? r.text)) };
  };
  const admin = await out("admin");
  for (const role of [...ALL_STAFF]) {
    expect(await out(role), `${role} on ${path}`).toEqual(admin);
  }
  return { roles: [...ALL_STAFF], ...admin };
}

/** The refusal of a jobseeker, of no token and of a bad token on one request. */
export async function refusals(
  path: string,
  opts: { method?: string; body?: unknown } = {}
) {
  const out: Record<string, unknown> = {};
  for (const who of ["jobseeker", "anon", "bad"] as const) {
    const r = await call(who, path, { ...opts, fixedClock: true });
    out[who] = { status: r.status, answer: r.json ?? r.text };
  }
  return out;
}

/**
 * The same write as each account that may not make it: all must be a 403 and `unchanged()` must still be true after.
 * Returns the answers, one per account, for the pin.
 */
export async function refusedWrites(
  who: readonly Who[],
  send: (who: Who) => ReturnType<typeof call>,
  unchanged: () => Promise<boolean>
) {
  const out: Record<string, unknown> = {};
  for (const w of who) {
    const r = await send(w);
    expect(r.status, `${w}: ${r.text}`).toBe(403);
    expect(await unchanged(), `${w} changed something`).toBe(true);
    out[w] = answerOfRun(r);
  }
  return out;
}

/** The seeded rows as they must be after a file's tests: positions, assignments and drafts (the ones the seed made). */
export async function seededState() {
  const positions = await Promise.all(
    Object.values(POSITION).map((id) => positionRow(id))
  );
  const assignments = await Promise.all(
    ASSIGNMENT.map(async (id) => {
      const r = await rest(
        `position_candidate_assignments?id=eq.${id}&select=*`
      );
      return (r.json as any[])[0];
    })
  );
  const drafts = await Promise.all(
    Object.values(DRAFT).map((id) => draftRow(id))
  );
  return { positions, assignments, drafts };
}
