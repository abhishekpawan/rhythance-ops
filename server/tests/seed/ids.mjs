// Fixed identities of the synthetic test data. Nothing here is real: addresses end in @example.test,
// phones are +1 555 numbers, the password is the same throwaway value for every test account on the
// local test database (which only ever runs on this machine).

export const PASSWORD = "Test-Passw0rd!";

/** The fixed clock the server and the date-based answers use: 10:00 on Tuesday 17 November 2026 in Toronto. */
export const FIXED_NOW = "2026-11-17T15:00:00.000Z";

const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/**
 * One account per role (the eight roles of docs/role-access-control.md, plus a super admin).
 * user_type and user_role are written to app_metadata, where the server and the database read them.
 */
export const STAFF = {
  admin: {
    id: uid(1),
    email: "admin@example.test",
    name: "Test Admin",
    userType: "admin",
    userRole: [],
  },
  superadmin: {
    id: uid(2),
    email: "superadmin@example.test",
    name: "Test Super Admin",
    userType: "admin",
    userRole: ["superadmin"],
  },
  recruiter: {
    id: uid(3),
    email: "recruiter@example.test",
    name: "Test Recruiter",
    userType: "recruiter",
    userRole: ["recruiter"],
  },
  bookkeeper: {
    id: uid(4),
    email: "bookkeeper@example.test",
    name: "Test Bookkeeper",
    userType: "recruiter",
    userRole: ["bookkeeper"],
  },
  recruiter_manager: {
    id: uid(5),
    email: "recruiter.manager@example.test",
    name: "Test Recruiter Manager",
    userType: "recruiter",
    userRole: ["recruiter_manager"],
  },
  accountant_manager: {
    id: uid(6),
    email: "accountant.manager@example.test",
    name: "Test Accountant Manager",
    userType: "recruiter",
    userRole: ["accountant_manager"],
  },
  sales: {
    id: uid(7),
    email: "sales@example.test",
    name: "Test Sales",
    userType: "recruiter",
    userRole: ["sales"],
  },
  recruiter_director: {
    id: uid(8),
    email: "recruiter.director@example.test",
    name: "Test Recruiter Director",
    userType: "recruiter",
    userRole: ["recruiter_director"],
  },
};

/** Jobseekers made by the server's admin path (role in app_metadata); each has a profile in the data file. */
export const JOBSEEKERS = {
  sin: {
    id: uid(11),
    email: "jobseeker.sin@example.test",
    name: "Sam Sinclair",
    mobile: "+15555550111",
  },
  cash: {
    id: uid(12),
    email: "jobseeker.cash@example.test",
    name: "Casey Cashman",
    mobile: "+15555550112",
  },
  hybrid: {
    id: uid(13),
    email: "jobseeker.hybrid@example.test",
    name: "Hana Hybrid",
    mobile: "+15555550113",
  },
  corp: {
    id: uid(14),
    email: "jobseeker.corp@example.test",
    name: "Corey Corporate",
    mobile: "+15555550114",
  },
  hybridEt: {
    id: uid(15),
    email: "jobseeker.hybrid.et@example.test",
    name: "Ely Etransfer",
    mobile: "+15555550115",
  },
};

/** Made through open sign-up (the anon key), so the 034 trigger gives it the jobseeker role. No profile. */
export const SIGNUP_JOBSEEKER = {
  email: "jobseeker.signup@example.test",
  name: "Sunny Signup",
  mobile: "+15555550199",
};

/**
 * R-10 (Auth and users): four more accounts, made by the admin path (no mail is sent).
 * pinned: a recruiter whose phone code goes to the number pinned in app_metadata (`twofa_phone`), which is not the number
 *   in the editable profile; reports to the recruiter manager (the hierarchy screens show one link).
 * noPhone: a recruiter with no number anywhere (the sign-in code cannot be sent: NO_2FA_PHONE).
 * unconfirmed: a jobseeker whose email was never confirmed (the "verify your email" answer).
 * invited: a recruiter invited but not onboarded (email not confirmed, onboarding_complete false, no phone).
 */
export const AUTH_EXTRA = {
  pinned: {
    id: uid(61),
    email: "recruiter.pinned@example.test",
    name: "Pia Pinned",
    pinnedPhone: "+15555550161",
    profilePhone: "+15555550162",
    managerId: uid(5),
  },
  noPhone: {
    id: uid(62),
    email: "recruiter.nophone@example.test",
    name: "Nora Nophone",
  },
  unconfirmed: {
    id: uid(63),
    email: "jobseeker.unconfirmed@example.test",
    name: "Una Unconfirmed",
    mobile: "+15555550163",
  },
  invited: {
    id: uid(64),
    email: "recruiter.invited@example.test",
    name: "Ivy Invited",
  },
};

/**
 * Support tickets of the seed (tests/seed/data.sql): fixed ids, ticket numbers 1 to 5 (the sequence hands them out in
 * insert order), fixed dates. Tickets made by a test at run time get the next numbers.
 * owner: who raised it. The messages and attachments are listed under `messages` and `attachments`.
 */
export const SUPPORT = {
  /** in progress, raised by the recruiter: agent reply, internal note, two files (one on the internal note) */
  recruiterBug: { id: uid(1001), number: 1 },
  /** resolved, raised by the bookkeeper */
  bookkeeperQuestion: { id: uid(1002), number: 2 },
  /** waiting on the client, raised by the admin */
  adminChange: { id: uid(1003), number: 3 },
  /** closed (confirmed by the client), raised by sales */
  salesFeature: { id: uid(1004), number: 4 },
  /** open and blocked, raised by the accountant manager */
  accountantBug: { id: uid(1005), number: 5 },
};
export const SUPPORT_SEEDED = Object.values(SUPPORT).map((t) => t.id);
/** Files of ticket 1: on the first message (visible to the owner, admins and agents) and on the internal note (agents only). */
export const SUPPORT_ATTACHMENTS = {
  onDescription: { id: uid(1081), ticket: SUPPORT.recruiterBug.id },
  onInternalNote: { id: uid(1082), ticket: SUPPORT.recruiterBug.id },
};

/** Files uploaded by the seed: bucket, object name, owner. */
export const FILES = {
  sinDocument: {
    bucket: "jobseeker-documents",
    name: `${JOBSEEKERS.sin.id}/id-document.pdf`,
  },
  cashDocument: {
    bucket: "jobseeker-documents",
    name: `${JOBSEEKERS.cash.id}/id-document.pdf`,
  },
  // 034: originals stay readable (the public consent page needs them); filled-consents/ is staff only
  signedConsent: {
    bucket: "consent-documents",
    name: `filled-consents/consent-${JOBSEEKERS.sin.id}.pdf`,
  },
  consentOriginal: {
    bucket: "consent-documents",
    name: "originals/test-consent.pdf",
  },
  invoiceFile: {
    bucket: "invoices",
    name: `${STAFF.recruiter.id}/invoice-900001.pdf`,
  },
  // support ticket 1: the two files the seeded attachment rows point to
  supportOnDescription: {
    bucket: "support-attachments",
    name: `${SUPPORT.recruiterBug.id}/screenshot-error.pdf`,
  },
  supportOnInternalNote: {
    bucket: "support-attachments",
    name: `${SUPPORT.recruiterBug.id}/internal-log.pdf`,
  },
};

export const PORTAL_ID = (n) => uid(n);

/** Ids the Reports pins use (the rows are in tests/seed/data.sql). */
export const CLIENTS = {
  northwind: uid(21),
  quebec: uid(22),
  pacific: uid(23),
  prairie: uid(24),
};
export const PROFILES = {
  sin: uid(41),
  cash: uid(42),
  hybrid: uid(43),
  corp: uid(44),
  hybridEt: uid(45),
};

/**
 * The position drafts of the seed (tests/seed/data.sql, R-8): the recruiter's (a client, a start date, rates), the
 * recruiter manager's (almost empty, no client) and the admin's (a client, no start date, last changed by the super
 * admin). A draft is read and deleted by its maker only; every staff account sees all three in the list.
 */
export const POSITION_DRAFTS = {
  recruiter: uid(3001),
  manager: uid(3002),
  admin: uid(3003),
};

/**
 * The consent rows of the seed (tests/seed/data.sql, R-7): templates, documents and records with fixed ids, and the
 * known tokens of the records (the public signing page opens by token). Document 81 is the older "test-consent.pdf".
 */
export const CONSENT = {
  templates: { waiver: uid(2001), retired: uid(2002) },
  documents: {
    testConsent: uid(81), // standard, made by the recruiter: Sam signed, Casey has not
    clientTerms: uid(2011), // standard, made by the super admin: Pacific has not signed
    autofill: uid(2012), // auto-fill from the waiver template, jobseekers: one signed, one expired, one pending
    retired: uid(2013), // inactive, with a pending record
  },
  records: {
    sinCompleted: {
      id: uid(2021),
      token: "seed-token-test-consent-sin-completed",
    },
    cashPending: {
      id: uid(2022),
      token: "seed-token-test-consent-cash-pending",
    },
    pacificPending: {
      id: uid(2023),
      token: "seed-token-client-terms-pacific-pending",
    },
    etCompleted: { id: uid(2024), token: "seed-token-autofill-et-completed" },
    sinExpired: { id: uid(2025), token: "seed-token-autofill-sin-expired" },
    hybridPending: {
      id: uid(2026),
      token: "seed-token-autofill-hybrid-pending",
    },
    corpRetired: { id: uid(2027), token: "seed-token-retired-corp-pending" },
  },
};
/** A real PDF with one page, stored by the seed at this path (pdf-lib needs a page to write on). */
export const CONSENT_AUTOFILL_PDF = {
  bucket: "consent-documents",
  name: "originals/autofill-agreement.pdf",
};

/**
 * The jobseeker profile drafts of the seed (tests/seed/data.sql, R-9): the recruiter's (steps filled in), the recruiter
 * manager's (almost empty, last changed by the director) and Casey's (a jobseeker's own, started before any profile).
 * An account has at most one draft, so a test that saves a draft as one of these three owners changes the seeded row:
 * `sweepJobseekers` (tests/pins/jobseeker-helpers.ts) puts them back.
 */
export const JOBSEEKER_DRAFTS = {
  recruiter: uid(4001),
  manager: uid(4002),
  jobseeker: uid(4003),
};
