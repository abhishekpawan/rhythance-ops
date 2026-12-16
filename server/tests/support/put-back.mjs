// Puts the test database back after a test or a journey wrote timesheets (R-4): the timesheets themselves, the activity
// rows the server logged for them, and the "last activity" dates the inactivity triggers (migration 014) moved to
// "now" on the clients and jobseeker profiles. The Reports pins read those dates (the "inactive" flags) and
// tests/access/by-role.test.ts counts the activity feed, so a write that leaves any of it behind fails other files,
// depending on which file runs first. Local database only (psql refuses anything else through requireLocal).
import { psql } from "./stack.mjs";

// the dates tests/seed/data.sql puts back at its end ("Last activity")
const CLIENT_DATES = [
  ["00000000-0000-4000-8000-000000000021", "2026-11-10T14:00:00Z"],
  ["00000000-0000-4000-8000-000000000022", "2026-11-12T14:00:00Z"],
  ["00000000-0000-4000-8000-000000000023", "2026-11-05T14:00:00Z"],
  ["00000000-0000-4000-8000-000000000024", "2026-09-01T14:00:00Z"],
];
const PROFILE_DATES = [
  ["00000000-0000-4000-8000-000000000041", "2026-11-08T14:00:00Z"],
  ["00000000-0000-4000-8000-000000000042", "2026-11-08T14:00:00Z"],
  ["00000000-0000-4000-8000-000000000043", "2026-11-08T14:00:00Z"],
  ["00000000-0000-4000-8000-000000000044", "2026-11-08T14:00:00Z"],
  ["00000000-0000-4000-8000-000000000045", "2026-08-15T14:00:00Z"],
];
const values = (rows) =>
  rows.map(([id, at]) => `('${id}', '${at}')`).join(", ");

const putBackDates = `
    SET session_replication_role = replica;
    UPDATE public.clients c SET last_activity_at = v.at::timestamptz
      FROM (VALUES ${values(CLIENT_DATES)}) AS v(id, at) WHERE c.id = v.id::uuid;
    UPDATE public.jobseeker_profiles p SET last_activity_at = v.at::timestamptz
      FROM (VALUES ${values(PROFILE_DATES)}) AS v(id, at) WHERE p.id = v.id::uuid;
    SET session_replication_role = origin;`;

/**
 * @param dbUrl the local test database
 * @param timesheetsWhere SQL condition (on public.timesheets) for the rows to delete
 */
export function putBackTimesheetWrites(dbUrl, timesheetsWhere) {
  const sql = `
    DELETE FROM public.timesheets WHERE ${timesheetsWhere};
    DELETE FROM public.recent_activities
      WHERE action_type IN ('create_timesheet', 'update_timesheet', 'delete_timesheet', 'send_bulk_timesheet_email');${putBackDates}`;
  const r = psql(dbUrl, { sql, singleTransaction: false });
  if (r.status !== 0)
    throw new Error(`could not put the test database back: ${r.stderr}`);
}

/**
 * The same for invoices (R-5): the invoices themselves, the activity rows the server logged for them, and the
 * last-activity dates the invoice triggers (migration 014) move on the client and on the jobseekers named in the
 * invoice's lines.
 * @param invoicesWhere SQL condition (on public.invoices) for the rows to delete
 */
export function putBackInvoiceWrites(dbUrl, invoicesWhere) {
  const sql = `
    DELETE FROM public.invoices WHERE ${invoicesWhere};
    DELETE FROM public.recent_activities
      WHERE action_type IN ('create_invoice', 'update_invoice', 'delete_invoice', 'send_invoice_email');${putBackDates}`;
  const r = psql(dbUrl, { sql, singleTransaction: false });
  if (r.status !== 0)
    throw new Error(`could not put the test database back: ${r.stderr}`);
}

/**
 * The same for clients (R-6): the clients and client drafts the pins and journeys made, the activity rows the server
 * logged for them, and the last-activity dates of the seeded clients and profiles.
 * @param clientsWhere SQL condition (on public.clients) for the rows to delete
 * @param draftsWhere SQL condition (on public.client_drafts) for the rows to delete
 */
export function putBackClientWrites(dbUrl, clientsWhere, draftsWhere) {
  const sql = `
    DELETE FROM public.clients WHERE ${clientsWhere};
    DELETE FROM public.client_drafts WHERE ${draftsWhere};
    DELETE FROM public.recent_activities
      WHERE action_type IN ('create_client', 'update_client', 'delete_client',
        'create_client_draft', 'update_client_draft', 'delete_client_draft');${putBackDates}`;
  const r = psql(dbUrl, { sql, singleTransaction: false });
  if (r.status !== 0)
    throw new Error(`could not put the test database back: ${r.stderr}`);
}

// the templates and documents tests/seed/data.sql makes (document 81 is the older one)
const SEEDED_CONSENT_TEMPLATES = [
  "00000000-0000-4000-8000-000000002001",
  "00000000-0000-4000-8000-000000002002",
];
const SEEDED_CONSENT_DOCUMENTS = [
  "00000000-0000-4000-8000-000000000081",
  "00000000-0000-4000-8000-000000002011",
  "00000000-0000-4000-8000-000000002012",
  "00000000-0000-4000-8000-000000002013",
];
const SEEDED_CONSENT_RECORDS = [
  "00000000-0000-4000-8000-000000002021",
  "00000000-0000-4000-8000-000000002022",
  "00000000-0000-4000-8000-000000002023",
  "00000000-0000-4000-8000-000000002024",
  "00000000-0000-4000-8000-000000002025",
  "00000000-0000-4000-8000-000000002026",
  "00000000-0000-4000-8000-000000002027",
];
const quoted = (ids) => ids.map((i) => `'${i}'`).join(", ");

/**
 * The same for consent (R-7): every document and template that is not one the seed made (a request made from a template
 * takes the template's file name, so the name says nothing; the shared jobseeker onboarding document goes too), the
 * records of those documents (they go with them), and the activity rows the server logged for consent requests, resends
 * and signatures (both the card's line and the team-only one, 042). The seeded templates, documents and records are never written by a test; the test that finishes a
 * file compares them with how they were.
 */
export function putBackConsentWrites(dbUrl) {
  const sql = `
    DELETE FROM public.consent_documents WHERE id NOT IN (${quoted(SEEDED_CONSENT_DOCUMENTS)});
    DELETE FROM public.consent_records WHERE id NOT IN (${quoted(SEEDED_CONSENT_RECORDS)});
    DELETE FROM public.consent_document_templates WHERE id NOT IN (${quoted(SEEDED_CONSENT_TEMPLATES)});
    DELETE FROM public.recent_activities
      WHERE action_type IN ('create_consent_request', 'resend_consent_request', 'user_consent_given', 'submit_consent', 'sign_consent');`;
  const r = psql(dbUrl, { sql, singleTransaction: false });
  if (r.status !== 0)
    throw new Error(`could not put the test database back: ${r.stderr}`);
}

// the positions, assignments and drafts tests/seed/data.sql makes (the older ones first)
const SEEDED_POSITIONS = [31, 32, 33, 34, 35, 36].map(
  (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
);
const SEEDED_ASSIGNMENTS = [71, 72, 73, 74, 75, 76, 77].map(
  (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
);
const SEEDED_POSITION_DRAFTS = [3001, 3002, 3003].map(
  (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
);

/**
 * The same for positions (R-8): every position, assignment and draft that is not one the seed made (an assignment goes
 * with its position, and one made on a seeded position goes by its own id), what the server logged for them (the seed's
 * own "assigned" line, id ...0091, stays), the seeded positions' `assigned_jobseekers` (a read of a position writes it
 * back in step with the assignments; the seed holds none), and the last-activity dates the inserts moved. The seeded
 * positions, assignments and drafts are never written by a test; the files that write compare them with how they were.
 */
export function putBackPositionWrites(dbUrl) {
  const sql = `
    DELETE FROM public.positions WHERE id NOT IN (${quoted(SEEDED_POSITIONS)});
    DELETE FROM public.position_candidate_assignments WHERE id NOT IN (${quoted(SEEDED_ASSIGNMENTS)});
    DELETE FROM public.position_drafts WHERE id NOT IN (${quoted(SEEDED_POSITION_DRAFTS)});
    UPDATE public.positions SET assigned_jobseekers = '{}' WHERE id IN (${quoted(SEEDED_POSITIONS)})
      AND assigned_jobseekers <> '{}';
    DELETE FROM public.recent_activities
      WHERE id <> '00000000-0000-4000-8000-000000000091'
        AND action_type IN ('create_position', 'update_position', 'delete_position', 'assign_jobseeker',
          'remove_jobseeker', 'create_position_draft', 'update_position_draft', 'delete_position_draft');${putBackDates}`;
  const r = psql(dbUrl, { sql, singleTransaction: false });
  if (r.status !== 0)
    throw new Error(`could not put the test database back: ${r.stderr}`);
}

// the profiles and drafts tests/seed/data.sql makes for jobseekers
const SEEDED_PROFILES = [41, 42, 43, 44, 45].map(
  (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
);
const SEEDED_JOBSEEKER_DRAFTS = [4001, 4002, 4003].map(
  (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
);

/**
 * The same for jobseeker profiles (R-9): every profile that is not one the seed made, every draft that is not one of the
 * seeded three, the sign-in accounts the tests made through the profile form (their e-mail starts with "r9-"; the profile
 * and the draft of an account go with it), the consent records made for them, and what the server logged for jobseekers
 * (the seed's own "assigned" line, id ...0091, stays). The seeded profiles are never written by a test (the files that
 * write compare them with how they were); the seeded drafts are, when their owner saves a draft: the pins put them back
 * themselves (`sweepJobseekers`).
 */
export function putBackJobseekerWrites(dbUrl) {
  // the delete trigger of jobseeker_profiles fails on every delete (inbox 162: its `user_id` is ambiguous), so the rows
  // are removed with triggers off; nothing in the seed points at a profile this module makes
  const sql = `
    SET session_replication_role = replica;
    DELETE FROM public.jobseeker_profiles WHERE id NOT IN (${quoted(SEEDED_PROFILES)});
    SET session_replication_role = origin;
    DELETE FROM public.jobseeker_profile_drafts WHERE id NOT IN (${quoted(SEEDED_JOBSEEKER_DRAFTS)});
    DELETE FROM public.consent_records
      WHERE consentable_id IN (SELECT id FROM auth.users WHERE email LIKE 'r9-%@example.test');
    DELETE FROM auth.users WHERE email LIKE 'r9-%@example.test';
    DELETE FROM public.recent_activities
      WHERE id <> '00000000-0000-4000-8000-000000000091'
        AND action_type IN ('create_jobseeker', 'update_jobseeker', 'delete_jobseeker', 'verify_jobseeker',
          'reject_jobseeker', 'pending_jobseeker');${putBackDates}`;
  const r = psql(dbUrl, { sql, singleTransaction: false });
  if (r.status !== 0)
    throw new Error(`could not put the test database back: ${r.stderr}`);
}
