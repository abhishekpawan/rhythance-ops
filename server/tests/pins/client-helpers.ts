// Helpers for the R-6 client pins (tests/pins/clients-*.test.ts): the eleven endpoints of server/src/routes/clients.ts,
// asked as the eight staff accounts and a jobseeker.
//
// Who may call what, worked out from the route file:
//   the five writes (POST /, PUT /:id, POST /draft, PUT /draft/:id, DELETE /draft/:id), since DEV-8 (inbox 93):
//   `authorizeExactRoles` with the four roles the screens offer them to (admin, recruiter_manager, accountant_manager,
//   recruiter_director), so five of the eight staff accounts (the super admin is an admin); recruiter, bookkeeper,
//   sales and a jobseeker get 403.
//   the reads (`authorizeRoles(["admin", "recruiter"])`, then `hasAccessRole`: the six recruiter-type roles all count as
//   "recruiter"): all eight staff accounts; a jobseeker gets 403.
//   DELETE /:id: `authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"])`: the three roles that
//   have the Delete Client button (and the super admin, who is an admin); the other five staff accounts get 403.
//
// Writes only on rows this module makes: a client or a draft whose company name starts with "R6 " (or whose notes
// start with "R6-PIN"). `sweepClients` removes them, what the server logged for them, and puts the clients' last-activity
// dates back (the Reports pins read those).
import { expect } from "vitest";
import { server, stack, supabase, tokenFor, staffEmails } from "../support/api";
import { putBackClientWrites } from "../support/put-back.mjs";
import { settle } from "./module-helpers";
import { answerOfRun, call, stampless, type Who } from "./timesheet-helpers";

export {
  answerOfRun,
  call,
  stampless,
  type Who,
  server,
  tokenFor,
  staffEmails,
};

const uid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** The four seeded clients: Ontario, Quebec, British Columbia, Alberta (USD). */
export const CLIENT = {
  northwind: uid(21),
  quebec: uid(22),
  pacific: uid(23),
  prairie: uid(24),
} as const;
/** The accounts that may create or change a client or a draft, and the staff accounts that may not. */
export const WRITERS = [
  "admin",
  "superadmin",
  "recruiter_manager",
  "accountant_manager",
  "recruiter_director",
] as const;
export const NOT_WRITERS = ["recruiter", "bookkeeper", "sales"] as const;

export const SEEDED_IDS = Object.values(CLIENT);
export const NO_SUCH_ID = "00000000-0000-4000-8000-0000000000ee";

export const NOTE = "R6-PIN";
let counter = 0;
/** A company name nobody else in the run uses, e.g. "R6 a 0001"; the tag keeps two files from meeting. */
export const nextName = (tag: string) =>
  `R6 ${tag} ${String(++counter).padStart(4, "0")}`;

/**
 * The same write as each account that may not make it (the other staff accounts and a jobseeker): all must be a 403
 * and `unchanged()` must still be true afterwards. Returns the answers, one per account, for the pin.
 */
export async function refusedWrites(
  send: (who: Who) => ReturnType<typeof call>,
  unchanged: () => Promise<boolean>
) {
  const out: Record<string, unknown> = {};
  for (const who of [...NOT_WRITERS, "jobseeker"] as const) {
    const r = await send(who);
    expect(r.status, `${who}: ${r.text}`).toBe(403);
    expect(await unchanged(), `${who} changed something`).toBe(true);
    out[who] = answerOfRun(r);
  }
  return out;
}

export interface Body {
  [k: string]: unknown;
}

/**
 * What the form always sends: the nine required fields, plus what the table needs (the server never checks it; a
 * field left out of the insert is stored as null, so the table's own default for the invoice language never applies).
 */
export function clientBody(name: string, over: Body = {}): Body {
  return {
    companyName: name,
    billingName: `${name} Billing`,
    contactPersonName1: "Rita Pin",
    emailAddress1: "rita.pin@example.test",
    mobile1: "+15555550199",
    streetAddress1: "9 Pin Street",
    city1: "Toronto",
    province1: "ON",
    postalCode1: "M5V 0A9",
    currency: "CAD",
    invoiceLanguage: "English",
    workProvince: "ON",
    preferredPaymentMethod: "Cheque",
    terms: "Net 30",
    payCycle: "Weekly - 1 week hold",
    creditLimit: "10000",
    notes: NOTE,
    ...over,
  };
}

/** Every field of the form, as the create page sends it after a person fills in all four sections. */
export function fullClientBody(name: string, over: Body = {}): Body {
  return clientBody(name, {
    shortCode: "R6F",
    listName: "Northwind",
    website: "https://example.test/pin",
    clientManager: "Test Recruiter Manager",
    salesPerson: "Test Sales",
    accountingPerson: "Test Bookkeeper",
    accountingManager: "Test Accountant Manager",
    clientRep: "Test Rep",
    mergeInvoice: true,
    wsibCode: "A1",
    contactPersonName2: "Sam Second",
    emailAddress2: "sam.second@example.test",
    invoiceCC2: true,
    mobile2: "+15555550198",
    contactPersonName3: "Tia Third",
    emailAddress3: "tia.third@example.test",
    invoiceCC3: false,
    mobile3: "+15555550197",
    dispatchDeptEmail: "dispatch@example.test",
    invoiceCCDispatch: true,
    accountsDeptEmail: "accounts@example.test",
    invoiceCCAccounts: true,
    invoiceLanguage: "French",
    streetAddress2: "2 Second Street",
    city2: "Montreal",
    province2: "QC",
    postalCode2: "H2Y 1A1",
    streetAddress3: "3 Third Street",
    city3: "Vancouver",
    province3: "BC",
    postalCode3: "V6B 1A1",
    ...over,
  });
}

/** Makes a client through the API and returns the answer's client (fails the test when it is not created). */
export async function makeClient(who: Who, tag: string, over: Body = {}) {
  const name = (over.companyName as string | undefined) ?? nextName(tag);
  const r = await call(who, "/api/clients", {
    method: "POST",
    body: clientBody(name, over),
  });
  expect(r.status, r.text).toBe(201);
  return r.json.client as Record<string, any>;
}

/** Makes a draft through the API and returns the answer's draft. */
export async function makeDraft(who: Who, tag: string, over: Body = {}) {
  const name = (over.companyName as string | undefined) ?? nextName(tag);
  const r = await call(who, "/api/clients/draft", {
    method: "POST",
    body: { companyName: name, notes: NOTE, ...over },
  });
  expect(r.status, r.text).toBe(201);
  return r.json.draft as Record<string, any>;
}

// ---- clean-up and reading the database -----------------------------------------------------------------------------

const serviceKey = () => stack().serviceKey;

const rest = (path: string, method = "GET", body?: unknown) =>
  supabase(`/rest/v1/${path}`, {
    token: serviceKey(),
    key: serviceKey(),
    method,
    body,
  });

/**
 * Puts the database back after a pin wrote: removes every client the pins made (found by name or note), every draft
 * (the test database has none of its own) and what the server logged for them, and the clients' last-activity dates.
 * The server logs a write after it has answered, so this waits a moment first for the last of those rows to arrive.
 */
export async function sweepClients() {
  await new Promise((r) => setTimeout(r, 600));
  putBackClientWrites(
    stack().dbUrl,
    `company_name LIKE 'R6 %' OR notes LIKE '${NOTE}%'`,
    "true"
  );
}

export async function clientRow(id: string) {
  const r = await rest(`clients?id=eq.${id}&select=*`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[])[0] ?? null;
}

export async function draftRow(id: string) {
  const r = await rest(`client_drafts?id=eq.${id}&select=*`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[])[0] ?? null;
}

export async function clientCount() {
  const r = await rest(`clients?select=id`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[]).length;
}

export async function draftCount() {
  const r = await rest(`client_drafts?select=id`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[]).length;
}

/** What the server logged for clients and drafts, oldest first (ids and stamps replaced by the caller's `generic`). */
export async function clientActivity() {
  const r = await rest(
    `recent_activities?or=(action_type.like.*_client,action_type.like.*_client_draft)&select=action_type,action_verb,display_message,primary_entity_type,primary_entity_id,primary_entity_name,category,priority,status,metadata,actor_id,actor_name&order=created_at.asc`
  );
  expect(r.status, r.text).toBe(200);
  return r.json as any[];
}

/** The activity rows, with the ids they hold replaced so two runs compare equal. */
export const activityLines = (rows: any[]) =>
  rows.map((a) => ({
    ...a,
    primary_entity_id: a.primary_entity_id ? "<id>" : a.primary_entity_id,
  }));

// ---- storing an answer -----------------------------------------------------------------------------------------------

/**
 * A stored client (or draft) row, or the client an answer holds, with what differs between runs and between the
 * accounts that made it replaced: the id, who made and changed it and the stamps.
 */
export function generic(row: Record<string, any>) {
  const out: Record<string, any> = { ...row, id: "<id>" };
  for (const k of [
    "created_by_user_id",
    "updated_by_user_id",
    "createdByUserId",
    "updatedByUserId",
  ]) {
    if (k in out && out[k] != null) out[k] = "<who>";
  }
  return settle(stampless(out)) as any;
}

/** A company name made by a pin, replaced, so rows made by different roles compare equal. */
export const nameless = (row: Record<string, any>) => {
  const out = { ...row };
  for (const k of ["company_name", "companyName"]) {
    if (k in out && out[k]) out[k] = "<name>";
  }
  for (const k of ["billing_name", "billingName"]) {
    if (k in out && out[k]) out[k] = "<billing name>";
  }
  return out;
};

export { settle };
