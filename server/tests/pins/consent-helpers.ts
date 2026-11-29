// Helpers for the R-7 consent pins (tests/pins/consent-*.test.ts): the twelve endpoints of server/src/routes/consent.ts,
// asked as the eight staff accounts, a jobseeker and nobody.
//
// Who may call what, worked out from the route file (every line is checked by a pin):
//   GET /templates, GET /documents, GET /records/:documentId, POST /resend: `authorizeRoles(["admin", "recruiter"])`, so
//     all eight staff accounts (every internal role counts as "recruiter"); a jobseeker gets 403.
//   POST /templates, DELETE /templates/:id: `authorizeRoles(["admin"])`: the accounts whose user type is admin, that is
//     the admin and the super admin; the six recruiter-type accounts and a jobseeker get 403.
//   POST /request: `requireSuperAdmin`: the account whose roles hold "superadmin" and nobody else, the admin included.
//   GET /view, POST /submit: no sign-in at all, the token is the credential.
//   GET /entity-records/:consentableId: `authenticateToken` and nothing else: any signed-in account, a jobseeker too.
//   GET /jobseeker-onboarding-consent: `authenticateToken`, then the user type must be jobseeker (anyone else 403).
//
// Writes only on rows this module makes: documents whose file name starts with "R7", templates named "R7...", the
// onboarding agreement template ("employmentAgreement", not in the seed) and the shared onboarding document and its
// records. `sweepConsent` removes them, what the server logged for them and the signed copies they stored. The seeded
// templates, documents and records are never written (`seedState` proves it).
import { expect } from "vitest";
import { CONSENT } from "../seed/ids.mjs";
import {
  server,
  serverUrl,
  signupEmail,
  stack,
  staffEmails,
  storage,
  supabase,
  tokenFor,
} from "../support/api";
import { putBackConsentWrites } from "../support/put-back.mjs";
import { settle } from "./module-helpers";
import {
  answerOfRun,
  call,
  emailsSent,
  mailOf,
  newEmails,
  stampless,
  type Who,
} from "./timesheet-helpers";

export {
  serverUrl,
  signupEmail,
  storage,
  answerOfRun,
  call,
  emailsSent,
  mailOf,
  newEmails,
  server,
  settle,
  stampless,
  tokenFor,
  staffEmails,
  type Who,
};
export { CONSENT };

export const NO_SUCH_ID = "00000000-0000-4000-8000-0000000000ee";
/** The two accounts whose user type is admin: they pass `authorizeRoles(["admin"])`. */
export const ADMIN_TYPE = ["admin", "superadmin"] as const;
/** The six recruiter-type accounts: they pass the "recruiter" lists and not the admin ones. */
export const RECRUITER_TYPE = [
  "recruiter",
  "bookkeeper",
  "recruiter_manager",
  "accountant_manager",
  "sales",
  "recruiter_director",
] as const;

let counter = 0;
/** A name nobody else in the run uses, e.g. "R7 a 0001"; the tag keeps two files from meeting. */
export const nextName = (tag: string) =>
  `R7 ${tag} ${String(++counter).padStart(4, "0")}`;
/** A signing token nobody else uses. */
export const nextToken = (tag: string) =>
  `r7-token-${tag}-${String(++counter).padStart(4, "0")}`;

// ---- the database and the files: reading, making, putting back -----------------------------------------------------

const serviceKey = () => stack().serviceKey;

export const rest = (path: string, method = "GET", body?: unknown) =>
  supabase(`/rest/v1/${path}`, {
    token: serviceKey(),
    key: serviceKey(),
    method,
    body,
    headers: method === "GET" ? undefined : { Prefer: "return=representation" },
  });

export async function rows(table: string, query = "select=*") {
  const r = await rest(`${table}?${query}`);
  expect(r.status, r.text).toBe(200);
  return r.json as Array<Record<string, any>>;
}
export const recordRow = async (id: string) =>
  (await rows("consent_records", `id=eq.${id}&select=*`))[0] ?? null;
export const documentRow = async (id: string) =>
  (await rows("consent_documents", `id=eq.${id}&select=*`))[0] ?? null;
export const templateRow = async (id: string) =>
  (await rows("consent_document_templates", `id=eq.${id}&select=*`))[0] ?? null;

/** Ids of records made by a test, so the copies they stored can be removed. */
const madeRecords = new Set<string>();

/** Removes every object under `prefix` of the consent bucket, folders included. */
async function removeUnder(prefix: string) {
  const s = stack();
  const listed = await supabase(`/storage/v1/object/list/consent-documents`, {
    token: s.serviceKey,
    key: s.serviceKey,
    method: "POST",
    body: { prefix, limit: 1000 },
  });
  if (listed.status !== 200) return;
  for (const item of listed.json as Array<{
    name: string;
    id: string | null;
  }>) {
    const path = `${prefix}/${item.name}`;
    if (item.id === null) await removeUnder(path);
    else
      await supabase(`/storage/v1/object/consent-documents`, {
        token: s.serviceKey,
        key: s.serviceKey,
        method: "DELETE",
        body: { prefixes: [path] },
      });
  }
}

/**
 * Puts the database and the bucket back after a pin wrote. The server logs a write after it has answered, so this waits
 * a moment first for the last of those rows to arrive.
 */
export async function sweepConsent() {
  await new Promise((r) => setTimeout(r, 600));
  putBackConsentWrites(stack().dbUrl);
  for (const id of madeRecords) await removeUnder(`filled-consents/${id}`);
  madeRecords.clear();
}

export interface Body {
  [k: string]: unknown;
}

/** A document made straight in the table (the pins that read or change a document need one the API did not make). */
export async function insertDocument(over: Body = {}) {
  const r = await rest("consent_documents", "POST", {
    file_name: nextName("doc") + ".pdf",
    file_path: "originals/test-consent.pdf",
    uploaded_by: "00000000-0000-4000-8000-000000000003",
    ...over,
  });
  expect(r.status, r.text).toBe(201);
  return (r.json as any[])[0] as Record<string, any>;
}

/** A record made straight in the table, with a token of its own; `consentable_id` is a seeded client or profile. */
export async function insertRecord(documentId: string, over: Body = {}) {
  const r = await rest("consent_records", "POST", {
    document_id: documentId,
    consentable_id: CONSENT_PEOPLE.sin,
    consentable_type: "jobseeker_profile",
    status: "pending",
    consent_token: nextToken("rec"),
    ...over,
  });
  expect(r.status, r.text).toBe(201);
  const row = (r.json as any[])[0] as Record<string, any>;
  madeRecords.add(row.id);
  return row;
}

/** Seeded people a record can point to (the profiles and the client of tests/seed/data.sql). */
export const CONSENT_PEOPLE = {
  sin: "00000000-0000-4000-8000-000000000041",
  cash: "00000000-0000-4000-8000-000000000042",
  hybrid: "00000000-0000-4000-8000-000000000043",
  corp: "00000000-0000-4000-8000-000000000044",
  hybridEt: "00000000-0000-4000-8000-000000000045",
  northwind: "00000000-0000-4000-8000-000000000021",
  pacific: "00000000-0000-4000-8000-000000000023",
} as const;

/** The two fields every template and auto-fill document needs, as the template page sends them. */
export const FIELDS = [
  {
    id: "f1",
    fieldType: "consentedName",
    label: "Full name",
    page: 1,
    xPct: 0.25,
    yPct: 0.5,
    size: 14,
  },
  {
    id: "f2",
    fieldType: "consentDate",
    label: "Date",
    page: 1,
    xPct: 0.25,
    yPct: 0.6,
    size: 12,
  },
];

const SEEDED_TABLES = [
  "consent_document_templates",
  "consent_documents",
  "consent_records",
] as const;

/** What the three consent tables hold, as plain data: taken before a file writes and compared after. */
export async function seedState() {
  const state: Record<string, Array<Record<string, any>>> = {};
  for (const table of SEEDED_TABLES)
    state[table] = await rows(table, "order=id");
  return state;
}

/** Fails when any template, document or record is not as it was when `before` was taken (and none was left behind). */
export async function expectSeedUnchanged(
  before: Awaited<ReturnType<typeof seedState>>
) {
  expect(await seedState()).toEqual(before);
}

// ---- what the server logged ----------------------------------------------------------------------------------------

const ACTION_TYPES = [
  "create_consent_request",
  "resend_consent_request",
  "user_consent_given",
  "submit_consent",
];

/**
 * What the server logged for consent, oldest first. The server logs after it has answered: waits (up to 3 s) until at
 * least `atLeast` rows are there; with 0 it waits a moment so a row that should NOT be written has time to show up.
 */
export async function consentActivity(atLeast = 0) {
  const until = Date.now() + 3000;
  let found: any[] = [];
  const query = `recent_activities?action_type=in.(${ACTION_TYPES.join(",")})&select=action_type,action_verb,display_message,primary_entity_type,primary_entity_id,primary_entity_name,secondary_entity_type,secondary_entity_id,secondary_entity_name,category,priority,status,metadata,actor_id,actor_name&order=created_at.asc`;
  for (;;) {
    const r = await rest(query);
    expect(r.status, r.text).toBe(200);
    found = r.json as any[];
    if (found.length >= atLeast || Date.now() > until) break;
    await new Promise((res) => setTimeout(res, 50));
  }
  if (atLeast === 0) await new Promise((res) => setTimeout(res, 400));
  const r = await rest(query);
  return r.json as any[];
}

/** The activity rows with the run-time ids replaced, so two runs compare equal. */
export const activityLines = (lines: any[]) =>
  lines.map((l) => ({
    ...l,
    primary_entity_id: l.primary_entity_id ? "<id>" : l.primary_entity_id,
    secondary_entity_id: l.secondary_entity_id ? "<id>" : l.secondary_entity_id,
    metadata: stampless(
      JSON.parse(
        JSON.stringify(l.metadata ?? null, (_k, v) =>
          typeof v === "string" &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(v) &&
          !/^00000000-0000-4000-8000-/.test(v)
            ? "<id>"
            : v
        )
      )
    ),
  }));

// ---- storing an answer ----------------------------------------------------------------------------------------------

/**
 * A stored row (or the camel-case document of an answer) with what differs between runs replaced: ids that are not
 * seeded, the account that made it, stamps, tokens and the random part of a stored file name.
 */
export function generic(value: unknown) {
  return JSON.parse(
    JSON.stringify(settle(stampless(value)), (k, v) => {
      if (typeof v !== "string") return v;
      let out = v.replace(/\b[0-9a-f]{64}\b/g, "<token>");
      out = out.replace(/\/\d{13}_/g, "/<ms>_");
      return out;
    })
  );
}

/** The answer of a request, stored: status and body with run-time parts replaced. */
export const answered = (r: { status: number; json: any; text: string }) =>
  generic({ status: r.status, answer: r.json ?? r.text });

export { answerOfRun as raw };

// ---- the sign-up jobseeker: the one account the onboarding pins may change ---------------------------------------------

/** The sign-up jobseeker (no profile): id and metadata, read with the service key. */
export async function signupUser() {
  const s = stack();
  const r = await supabase(`/auth/v1/admin/users?per_page=200`, {
    token: s.serviceKey,
    key: s.serviceKey,
  });
  expect(r.status, r.text).toBe(200);
  const user = (r.json.users as any[]).find((u) => u.email === signupEmail);
  expect(user, "the sign-up jobseeker").toBeTruthy();
  return user as {
    id: string;
    user_metadata: Record<string, unknown>;
    app_metadata: Record<string, unknown>;
  };
}

/** Takes `employment_agreement_signed` off the sign-up jobseeker again (a null deletes a key of the metadata). */
export async function unsignSignupUser() {
  const user = await signupUser();
  const s = stack();
  const r = await supabase(`/auth/v1/admin/users/${user.id}`, {
    token: s.serviceKey,
    key: s.serviceKey,
    method: "PUT",
    body: { user_metadata: { employment_agreement_signed: null } },
  });
  expect(r.status, r.text).toBe(200);
}
