// Helpers for the R-9 jobseeker pins (tests/pins/jobseekers-*.test.ts, profile-*.test.ts): the twelve endpoints of
// server/src/routes/jobseekers.ts (eleven here; `position-candidates` is pinned with the positions, R-8) and the five of
// server/src/routes/profile.ts, asked as the eight staff accounts, the jobseekers and nobody.
//
// Who may call what, worked out from the route files (every line is checked by a pin). Inbox 158 to 161 (DEV-12) gave
// the routes the role lists of server/src/config/jobseekerRoles.ts, the same as the screens:
//   router.use(authenticateToken) on all of /api/jobseekers: no token 401, a bad token 403.
//   WRITE roles (admin, recruiter, recruiter manager, director; the super admin is an admin): POST /api/profile/submit (any
//     address), POST /drafts, GET /drafts, GET /drafts/:id, DELETE /drafts/:id, GET /api/profile/check-email (any address);
//     PUT /profile/:id/update and PUT /drafts/:id for staff. The bookkeeper, the accountant manager, sales and a jobseeker
//     (for an address that is not their own, or a draft that is not theirs) get 403 and nothing is stored.
//   VIEW roles (the same four plus bookkeeper and accountant manager, not sales): GET /, PUT /profile/:id/activate, and for
//     staff GET /profile/:id and PUT /profile/:id/status.
//   A jobseeker keeps their own profile: GET /profile/:id, PUT /profile/:id/update (without the staff-only pay fields),
//     PUT /drafts/:id on their own draft, PUT /profile/:id/status to "pending" only, POST /api/profile/submit for their own
//     e-mail address (no new account, no password) and GET /api/profile/check-email for it.
//   DELETE /profile/:id: `authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"])` (the super admin is
//     an admin): the other four staff accounts and a jobseeker get 403.
//   GET /position-candidates/:id: `isAdminOrRecruiter` (pinned with the positions, R-8).
//   GET /api/profile, PUT and GET /api/profile/draft: any signed-in account (the jobseeker's own).
//   The screens (the journeys in e2e/tests/jobseekers-list-view.spec.ts count them): All Jobseekers and the profile view,
//     with Update Status and Mark Active, for admin, recruiter, bookkeeper, recruiter manager, accountant manager and
//     director (not sales); Create, Edit, Drafts and SIN / Work permit management for admin, recruiter, recruiter manager
//     and director; Delete for admin, recruiter manager and director (client/src/constants/accessControl.ts).
//
// Writes only on rows this module makes: profiles whose e-mail starts with "r9-" and the sign-in accounts that go with
// them, drafts and what the server logged for them. `sweepJobseekers` removes them, puts the seeded drafts back, and
// the seeded profiles are never written (`seededState` proves it).
import { expect } from "vitest";
import { JOBSEEKER_DRAFTS, JOBSEEKERS, PROFILES } from "../seed/ids.mjs";
import {
  server,
  stack,
  STAFF,
  supabase,
  tokenFor,
  type Reply,
} from "../support/api";
import { putBackJobseekerWrites } from "../support/put-back.mjs";
import {
  answerOf,
  answerOfRun,
  call,
  emailsSent,
  mailOf,
  newEmails,
  outbound,
  stampless,
  type Who,
} from "./timesheet-helpers";
import { settle } from "./module-helpers";

export {
  answerOf,
  answerOfRun,
  call,
  emailsSent,
  mailOf,
  newEmails,
  outbound,
  settle,
  stampless,
  type Who,
};
export { JOBSEEKER_DRAFTS, JOBSEEKERS, PROFILES };

/** The staff accounts' user ids, by role. */
export const STAFF_IDS = Object.fromEntries(
  Object.entries(STAFF).map(([role, a]) => [role, (a as { id: string }).id])
) as Record<string, string>;

export const NO_SUCH_ID = "00000000-0000-4000-8000-0000000000ee";

/** The eight staff accounts. */
export const ALL_STAFF = [
  "admin",
  "superadmin",
  "recruiter",
  "bookkeeper",
  "recruiter_manager",
  "accountant_manager",
  "sales",
  "recruiter_director",
] as const;
/** The accounts whose screens open All Jobseekers and the profile view: every staff account but sales. */
export const SCREEN_READERS = [
  "admin",
  "superadmin",
  "recruiter",
  "bookkeeper",
  "recruiter_manager",
  "accountant_manager",
  "recruiter_director",
] as const;
/** Who the screens (and the server) offer Create, Edit, Drafts and SIN / Work permit management to. */
export const SCREEN_WRITERS = [
  "admin",
  "superadmin",
  "recruiter",
  "recruiter_manager",
  "recruiter_director",
] as const;
/** The staff accounts the screens do not offer Create, Edit and Drafts to, and whom the server refuses on those routes (inbox 158). */
export const BEYOND_SCREEN = [
  "bookkeeper",
  "accountant_manager",
  "sales",
] as const;
/** The staff account that opens no jobseeker page, and whom the server refuses the list, a profile and the status buttons. */
export const NOT_VIEWERS = ["sales"] as const;
/** Who may delete a profile, by the route and by the screen. */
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

let counter = 0;
/** An e-mail no other row of the run uses, e.g. "r9-a-001@example.test"; the sweep removes every account that starts "r9-". */
export const nextEmail = (tag: string) =>
  `r9-${tag}-${String(++counter).padStart(3, "0")}@example.test`;

const doc = (documentType: string, n: number, fileName: string) => ({
  documentType,
  documentTitle: `R9 ${documentType}`,
  documentPath: `r9-nobody/${documentType}/${n}-${fileName}`,
  documentFileName: fileName,
  documentNotes: "",
  id: `00000000-0000-4000-8000-${String(9000 + n).padStart(12, "0")}`,
});

/** The two documents the ordinary rules ask for (SIN and government ID); nothing is uploaded, the paths are only text. */
export const documentsFor = (n = 1) => [
  doc("sin", n, "sin.pdf"),
  doc("government_id", n, "id.pdf"),
];

/**
 * What the Create Profile form sends for an ordinary profile (a Canadian SIN, a driver's licence, direct deposit), written
 * by hand: every key the form holds. A case overrides what it needs. Every value is synthetic.
 */
export function profileBody(tag: string, over: Body = {}): Body {
  return {
    firstName: "R9",
    lastName: `Pin ${tag}`,
    dob: "1990-05-05",
    email: nextEmail(tag),
    billingEmail: "",
    mobile: "+1 555 555 0400",
    licenseNumber: "R9-LIC-0001",
    passportNumber: "",
    sinNumber: "000000010",
    sinExpiry: "",
    workPermitUci: "",
    workPermitExpiry: "",
    businessNumber: "",
    corporationName: "",
    street: "9 Pin Street",
    city: "Toronto",
    province: "ON",
    postalCode: "M5V 0A9",
    workPreference: "Warehouse and driving work, days",
    bio: "R9 pin profile. Synthetic. ".repeat(4).trim(),
    licenseType: "G",
    experience: "3 years",
    manualDriving: "Yes",
    availability: "Full-Time",
    weekendAvailability: false,
    payrateType: "Hourly",
    billRate: "35.00",
    payRate: "20.00",
    paymentMethod: "SIN-Direct Deposit",
    hstGst: "",
    cashDeduction: "",
    sinPayrollHoursCap: "",
    overtimeEnabled: false,
    overtimeHours: "",
    overtimeBillRate: "",
    overtimePayRate: "",
    documents: documentsFor(),
    ...over,
  };
}

// ---- asking ------------------------------------------------------------------------------------------------------------

/** One request with a token you already have (a jobseeker made through the profile form signs in with the password it was given). */
export const withToken = (
  token: string | undefined,
  path: string,
  opts: { method?: string; body?: unknown; fixedClock?: boolean } = {}
): Promise<Reply> => server(path, { ...opts, token });

export const submit = (who: Who | "anon" | "bad", body: Body) =>
  call(who, "/api/profile/submit", { method: "POST", body });

export interface Made {
  /** the stored row, as the answer shows it */
  profile: Record<string, any>;
  email: string;
  /** the throwaway password the server gave the new account */
  password: string;
  /** a token of the new account, signed in with it */
  token: () => Promise<string>;
  reply: Reply;
}

/** Makes a profile through the form's endpoint and returns it with a way to sign in as its owner (fails the test when it is not created). */
export async function makeProfile(
  who: Who,
  tag: string,
  over: Body = {}
): Promise<Made> {
  const body = profileBody(tag, over);
  const reply = await submit(who, body);
  expect(reply.status, reply.text).toBe(200);
  const email = String(body.email).trim().toLowerCase();
  return {
    profile: reply.json.profile,
    email,
    password: reply.json.password,
    token: () => tokenFor(email, reply.json.password),
    reply,
  };
}

// ---- reading rows (service key) -----------------------------------------------------------------------------------------

const serviceKey = () => stack().serviceKey;
const rest = (path: string, method = "GET", body?: unknown) =>
  supabase(`/rest/v1/${path}`, {
    token: serviceKey(),
    key: serviceKey(),
    method,
    body,
  });

export async function profileRow(id: string) {
  const r = await rest(`jobseeker_profiles?id=eq.${id}&select=*`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[])[0] ?? null;
}
export async function profileCount() {
  const r = await rest(`jobseeker_profiles?select=id`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[]).length;
}
export async function draftRow(id: string) {
  const r = await rest(`jobseeker_profile_drafts?id=eq.${id}&select=*`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[])[0] ?? null;
}
export async function draftOf(userId: string) {
  const r = await rest(
    `jobseeker_profile_drafts?user_id=eq.${userId}&select=*`
  );
  expect(r.status, r.text).toBe(200);
  return r.json as any[];
}
export async function draftCount() {
  const r = await rest(`jobseeker_profile_drafts?select=id`);
  expect(r.status, r.text).toBe(200);
  return (r.json as any[]).length;
}
/** The sign-in account with this e-mail (service key), or null. */
export async function authUser(email: string) {
  const r = await supabase(`/auth/v1/admin/users?per_page=1000`, {
    token: serviceKey(),
    key: serviceKey(),
  });
  expect(r.status, r.text).toBe(200);
  return (
    (r.json.users as any[]).find((u) => u.email === email.toLowerCase()) ?? null
  );
}
/** Writes columns of a row straight into a table (to hold a state the API cannot make). */
export async function patch(table: string, id: string, fields: Body) {
  const r = await rest(`${table}?id=eq.${id}`, "PATCH", fields);
  expect(r.status, r.text).toBeLessThan(300);
}

/** The calls the server made to the AI document check stand-in (path and size only; nothing leaves the machine). */
export const aiChecks = () => outbound().filter((l) => l.kind === "ai-check");
/** The check is fire-and-forget: wait (up to 5 s) for `n` more calls than `before`. */
export async function newAiChecks(before: number, n: number) {
  const until = Date.now() + 5000;
  while (Date.now() < until && aiChecks().length < before + n) {
    await new Promise((r) => setTimeout(r, 50));
  }
  await new Promise((r) => setTimeout(r, n === 0 ? 400 : 50));
  return aiChecks().slice(before);
}

/** What the server logged for jobseekers, oldest first (the seed's own line is left out). */
export async function jobseekerActivity() {
  await new Promise((r) => setTimeout(r, 800));
  const r = await rest(
    `recent_activities?id=neq.00000000-0000-4000-8000-000000000091&action_type=in.(create_jobseeker,update_jobseeker,delete_jobseeker,verify_jobseeker,reject_jobseeker,pending_jobseeker)&select=action_type,action_verb,display_message,primary_entity_type,primary_entity_id,primary_entity_name,category,priority,status,metadata,actor_id,actor_name&order=created_at.asc`
  );
  expect(r.status, r.text).toBe(200);
  return JSON.parse(
    JSON.stringify(
      (r.json as any[]).map((a) => ({
        ...a,
        primary_entity_id: a.primary_entity_id ? "<id>" : a.primary_entity_id,
        actor_id: a.actor_id ? "<who>" : a.actor_id,
      }))
    )
      // the counters in the e-mails and names this module's tests make are not part of what the server logged
      .replace(/r9-([a-z]+)-\d{3}@/g, "r9-$1-<n>@")
      .replace(/Pin ([a-z]+)/g, "Pin $1")
  ) as any[];
}

// ---- clean-up and the seeded rows ----------------------------------------------------------------------------------------

export interface Seeded {
  profiles: any[];
  drafts: any[];
}

/** The seeded profiles and drafts as they are now (read before a file writes and compared with `seededState` after). */
export async function seededSnapshot(): Promise<Seeded> {
  const profiles = await rest(
    `jobseeker_profiles?id=in.(${Object.values(PROFILES).join(",")})&select=*&order=id.asc`
  );
  const drafts = await rest(
    `jobseeker_profile_drafts?id=in.(${Object.values(JOBSEEKER_DRAFTS).join(",")})&select=*&order=id.asc`
  );
  expect(profiles.status, profiles.text).toBe(200);
  expect(drafts.status, drafts.text).toBe(200);
  return { profiles: profiles.json, drafts: drafts.json };
}

/**
 * Puts the database back after a pin wrote: removes every profile, draft and sign-in account that is not one the seed
 * made, what the server logged for them and the last-activity dates (`support/put-back.mjs`), then writes the seeded
 * drafts back as `before` holds them (saving a draft as its owner changes the seeded row: an account has one draft). The
 * server logs a write after it has answered, so this waits a moment first.
 */
export async function sweepJobseekers(before?: Seeded) {
  await new Promise((r) => setTimeout(r, 600));
  putBackJobseekerWrites(stack().dbUrl);
  if (before) {
    // a create by a draft's owner removes the draft (the route deletes the creator's draft), so put each back whole
    const r = await supabase("/rest/v1/jobseeker_profile_drafts", {
      token: serviceKey(),
      key: serviceKey(),
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: before.drafts,
    });
    expect(r.status, r.text).toBeLessThan(300);
  }
}

/**
 * The seeded profiles are exactly as they were: a test that must not write them proves it here. The seeded drafts are
 * compared only after the sweep has put them back (`withDrafts`): a profile made by a draft's owner removes the draft.
 */
export async function seededState(before: Seeded, withDrafts = false) {
  const now = await seededSnapshot();
  expect(now.profiles).toEqual(before.profiles);
  if (withDrafts) expect(now.drafts).toEqual(before.drafts);
}

/** The answer of a draft list with the accounts' own last-change stamps left out (they move with every sign-in). */
export const withoutAccountStamps = (value: unknown) =>
  JSON.parse(
    JSON.stringify(value, (k, v) =>
      k === "creatorDetails" || k === "updaterDetails"
        ? v && { ...v, createdAt: "<account>", updatedAt: "<account>" }
        : v
    )
  );

/** The refused accounts' answers, each checked to have changed nothing (`unchanged` returns true while nothing changed). */
export async function refusedWrites(
  roles: readonly Who[],
  ask: (who: Who) => Promise<Reply>,
  unchanged: () => Promise<boolean>,
  expectedStatus = 403
) {
  const out: Record<string, unknown> = {};
  for (const who of roles) {
    const r = await ask(who);
    expect(r.status, `${who}: ${r.text}`).toBe(expectedStatus);
    expect(await unchanged(), `${who} changed something`).toBe(true);
    out[who] = answerOf(r);
  }
  return out;
}

// ---- accounts ----------------------------------------------------------------------------------------------------------

export interface Account {
  id: string;
  email: string;
  password: string;
  token: () => Promise<string>;
}

/**
 * A sign-in account of its own (e-mail "r9-...", removed by the sweep): a jobseeker with no profile yet, or a staff
 * account. Made through the auth API with the service key, like the seeded ones; `roles` go to app_metadata.
 */
export async function makeAccount(
  tag: string,
  kind: "jobseeker" | "recruiter" = "jobseeker",
  roles: string[] = kind === "recruiter" ? ["recruiter"] : [],
  metadata: Body = {}
): Promise<Account> {
  const email = nextEmail(tag);
  const password = "Test-Passw0rd!";
  const r = await supabase(`/auth/v1/admin/users`, {
    token: serviceKey(),
    key: serviceKey(),
    method: "POST",
    body: {
      email,
      password,
      email_confirm: true,
      app_metadata: { user_type: kind, user_role: roles },
      user_metadata: {
        name: `R9 ${tag}`,
        user_type: kind,
        user_role: roles,
        ...metadata,
      },
    },
  });
  expect(r.status, r.text).toBeLessThan(300);
  return {
    id: r.json.id,
    email,
    password,
    token: () => tokenFor(email, password),
  };
}
