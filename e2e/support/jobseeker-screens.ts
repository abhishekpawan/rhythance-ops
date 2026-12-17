// Helpers for the Jobseekers journeys (R-9): what the seed holds, the requests the jobseeker screens send (made visible so
// the journeys can compare the body the browser sent with one written by hand), rows made through the server to open for
// editing, accounts of their own for the jobseeker's own screens, and a sweep that puts the database back.
//
// The expected request bodies are written by hand in the specs (never copied from a run). The form is driven with plain
// ids: every field of the Create Profile form is a text box, a native dropdown or a check box.
import {
  expect,
  type Locator,
  type Page,
  type Request,
} from "@playwright/test";
import { putBackJobseekerWrites } from "../../server/tests/support/put-back.mjs";
import { localStack } from "../../server/tests/support/stack.mjs";
import { PASSWORD } from "./accounts";

const uid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** The five seeded profiles (tests/seed/data.sql), by the jobseeker they belong to. */
export const PROFILE = {
  sin: uid(41), // Sam Sinclair, verified, SIN-Direct Deposit, one ID document
  cash: uid(42), // Casey Cashman, verified, Cash 10 percent
  hybrid: uid(43), // Hana Hybrid, verified, SIN and cash, 20 hours, no documents
  corp: uid(44), // Corey Corporate, verified, Corporation, 13 percent, Montreal
  hybridEt: uid(45), // Ely Etransfer, pending, SIN and e-Transfer, a work permit, SIN expires 2026-11-01
};
export const SEEDED_PROFILES = Object.values(PROFILE);
/** The seeded drafts of the Create Profile form: the recruiter's, the recruiter manager's, Casey's. */
export const DRAFT = {
  recruiter: uid(4001),
  manager: uid(4002),
  jobseeker: uid(4003),
};

const stack = localStack();
const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${stack.apiUrl}${path}`, {
    ...init,
    headers: {
      apikey: stack.serviceKey,
      Authorization: `Bearer ${stack.serviceKey}`,
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string>),
    },
  });

// ---- the database: put back what a journey wrote -------------------------------------------------------------------

/** Files the journeys uploaded into the documents bucket (paths seen in the requests), removed by the sweep. */
const uploaded = new Set<string>();

/**
 * Puts the database back: removes every profile, draft and sign-in account these journeys made (e-mail "r9-..."), what
 * the server logged for them and the last-activity dates (`server/tests/support/put-back.mjs`), and the files they
 * uploaded. The server logs after it has answered, so it waits a moment first.
 */
export async function sweepJobseekers() {
  await new Promise((r) => setTimeout(r, 600));
  putBackJobseekerWrites(stack.dbUrl);
  if (uploaded.size) {
    await rest("/storage/v1/object/jobseeker-documents", {
      method: "DELETE",
      body: JSON.stringify({ prefixes: [...uploaded] }),
    });
    uploaded.clear();
  }
}

/** Every profile row that is not a seeded one, oldest first. */
export async function savedProfiles() {
  const r = await rest(
    `/rest/v1/jobseeker_profiles?id=not.in.(${SEEDED_PROFILES.join(",")})&select=*&order=created_at.asc`
  );
  expect(r.status).toBe(200);
  return (await r.json()) as Array<Record<string, any>>;
}

export async function profileRow(id: string) {
  const r = await rest(`/rest/v1/jobseeker_profiles?id=eq.${id}&select=*`);
  expect(r.status).toBe(200);
  return ((await r.json()) as any[])[0] ?? null;
}

/** Every draft row that is not a seeded one, oldest first. */
export async function savedDrafts() {
  const r = await rest(
    `/rest/v1/jobseeker_profile_drafts?id=not.in.(${Object.values(DRAFT).join(",")})&select=*&order=created_at.asc`
  );
  expect(r.status).toBe(200);
  return (await r.json()) as Array<Record<string, any>>;
}

/** Writes columns of a profile row straight into the table (to hold a state the screens cannot make, e.g. a rejected one). */
export async function patchProfile(
  id: string,
  fields: Record<string, unknown>
) {
  const r = await rest(`/rest/v1/jobseeker_profiles?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify(fields),
  });
  if (r.status >= 300)
    throw new Error(`could not patch the profile: ${await r.text()}`);
}

/**
 * Sets keys of a sign-in account's `user_metadata` (the admin API: keys not named stay) and returns what the keys were
 * before, to put back with the same call.
 */
export async function setUserMetadata(
  userId: string,
  keys: Record<string, unknown>
) {
  const read = await rest(`/auth/v1/admin/users/${userId}`);
  expect(read.status).toBe(200);
  const before = ((await read.json()).user_metadata ?? {}) as Record<
    string,
    unknown
  >;
  const r = await rest(`/auth/v1/admin/users/${userId}`, {
    method: "PUT",
    body: JSON.stringify({ user_metadata: { ...before, ...keys } }),
  });
  expect(r.status, await r.clone().text()).toBeLessThan(300);
  return Object.fromEntries(Object.keys(keys).map((k) => [k, before[k]]));
}

/** Remembers the files a request named, so that the sweep removes them. */
export function rememberUploads(documents: Array<Record<string, any>>) {
  for (const d of documents) if (d.documentPath) uploaded.add(d.documentPath);
}

// ---- rows made through the server ---------------------------------------------------------------------------------------

let counter = 0;
export const nextEmail = (tag: string) =>
  `r9-${tag}-${String(++counter).padStart(3, "0")}@example.test`;

const adminToken = async () => {
  const { signIn } = await import("../../server/tests/seed/users.mjs");
  return signIn(stack, "admin@example.test");
};

/** The body the Create Profile form sends for an ordinary profile (a Canadian SIN, a driver's licence), by hand. */
export function profilePayload(
  tag: string,
  over: Record<string, unknown> = {}
) {
  return {
    firstName: "R9",
    lastName: `Journey ${tag}`,
    dob: "1990-05-05",
    email: nextEmail(tag),
    billingEmail: "",
    mobile: "+1 555 555 0600",
    licenseNumber: "R9-LIC-0001",
    passportNumber: "",
    sinNumber: "130692544",
    sinExpiry: "",
    workPermitUci: "",
    workPermitExpiry: "",
    businessNumber: "",
    corporationName: "",
    street: "9 Journey Street",
    city: "Toronto",
    province: "ON",
    postalCode: "M5V 0A9",
    workPreference: "Warehouse and driving work, days",
    bio: "R9 journey profile. Synthetic. ".repeat(4).trim(),
    licenseType: "G",
    experience: "6-12 Months",
    manualDriving: "NA",
    availability: "Full-Time",
    weekendAvailability: false,
    payrateType: "Hourly",
    billRate: "0",
    payRate: "20.50",
    paymentMethod: "SIN-Direct Deposit",
    hstGst: "",
    cashDeduction: "0",
    sinPayrollHoursCap: "",
    overtimeEnabled: false,
    overtimeHours: "",
    overtimeBillRate: "",
    overtimePayRate: "",
    documents: [
      {
        documentType: "sin",
        documentPath: "r9-nobody/sin/journey.pdf",
        documentFileName: "sin.pdf",
        id: "00000000-0000-4000-8000-000000009101",
      },
      {
        documentType: "government_id",
        documentPath: "r9-nobody/government_id/journey.pdf",
        documentFileName: "id.pdf",
        id: "00000000-0000-4000-8000-000000009102",
      },
    ],
    ...over,
  };
}

/** Makes a profile through the server like the form would (to open it, to list it); returns the row and the account's password. */
export async function createProfileThroughServer(
  tag: string,
  over: Record<string, unknown> = {}
) {
  const body = profilePayload(tag, over);
  const res = await fetch(`${process.env.E2E_SERVER_URL}/api/profile/submit`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await adminToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  expect(res.status, await res.clone().text()).toBe(200);
  const json = await res.json();
  return {
    profile: json.profile as Record<string, any>,
    password: json.password as string,
    email: String(body.email),
  };
}

/** A jobseeker account with no profile yet, of its own (removed by the sweep): the person who makes their own profile. */
export async function createJobseekerAccount(tag: string) {
  const email = nextEmail(tag);
  const r = await rest("/auth/v1/admin/users", {
    method: "POST",
    body: JSON.stringify({
      email,
      password: PASSWORD,
      email_confirm: true,
      app_metadata: { user_type: "jobseeker", user_role: [] },
      user_metadata: {
        name: `R9 ${tag}`,
        phoneNumber: "+15555550700",
        user_type: "jobseeker",
        user_role: [],
      },
    }),
  });
  expect(r.status, await r.clone().text()).toBeLessThan(300);
  const user = await r.json();
  return { id: user.id as string, email, name: `R9 ${tag}` };
}

// ---- the requests a screen sends -------------------------------------------------------------------------------------

export interface Calls {
  creates: Request[];
  updates: Request[];
  statuses: Request[];
  activates: Request[];
  deletes: Request[];
  /** the staff form's draft saves (POST and PUT /api/jobseekers/drafts) */
  draftSaves: Request[];
  /** a jobseeker's own form's draft saves (PUT /api/profile/draft) */
  ownDraftSaves: Request[];
  draftDeletes: Request[];
  emailChecks: Request[];
}

/** The jobseeker requests of a page, by kind. */
export function watchJobseekerCalls(page: Page): Calls {
  const calls: Calls = {
    creates: [],
    updates: [],
    statuses: [],
    activates: [],
    deletes: [],
    draftSaves: [],
    ownDraftSaves: [],
    draftDeletes: [],
    emailChecks: [],
  };
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    const m = r.method();
    if (m === "POST" && pathname === "/api/profile/submit")
      calls.creates.push(r);
    else if (m === "PUT" && pathname === "/api/profile/draft")
      calls.ownDraftSaves.push(r);
    else if (m === "GET" && pathname === "/api/profile/check-email")
      calls.emailChecks.push(r);
    else if (
      (m === "POST" && pathname === "/api/jobseekers/drafts") ||
      (m === "PUT" && /^\/api\/jobseekers\/drafts\/[^/]+$/.test(pathname))
    )
      calls.draftSaves.push(r);
    else if (
      m === "DELETE" &&
      /^\/api\/jobseekers\/drafts\/[^/]+$/.test(pathname)
    )
      calls.draftDeletes.push(r);
    else if (
      m === "PUT" &&
      /^\/api\/jobseekers\/profile\/[^/]+\/update$/.test(pathname)
    )
      calls.updates.push(r);
    else if (
      m === "PUT" &&
      /^\/api\/jobseekers\/profile\/[^/]+\/status$/.test(pathname)
    )
      calls.statuses.push(r);
    else if (
      m === "PUT" &&
      /^\/api\/jobseekers\/profile\/[^/]+\/activate$/.test(pathname)
    )
      calls.activates.push(r);
    else if (
      m === "DELETE" &&
      /^\/api\/jobseekers\/profile\/[^/]+$/.test(pathname)
    )
      calls.deletes.push(r);
  });
  return calls;
}

/** Waits until a request has been sent and answered with a success, and returns it. */
export async function answered(list: Request[], n = 1) {
  await expect(async () => {
    expect(list.length).toBeGreaterThanOrEqual(n);
    for (const r of list)
      expect((await r.response())?.status(), r.url()).toBeLessThan(300);
  }).toPass({ timeout: 40_000 });
  return list[n - 1];
}

/** The body of a JSON request. */
export const bodyOf = (r: Request) => r.postDataJSON() as Record<string, any>;

/**
 * The documents of a request body with what differs between runs replaced (the file name the browser made up and the
 * document id): the type, the title, the notes and the original file name stay.
 */
export function documentsOf(body: Record<string, any>) {
  rememberUploads(body.documents ?? []);
  return (body.documents ?? []).map((d: Record<string, any>) => ({
    ...d,
    documentPath: d.documentPath
      ? String(d.documentPath).replace(
          /^[0-9a-f-]{36}\/([a-z_]+)\/[0-9a-f-]{36}\.(\w+)$/,
          "<user>/$1/<uuid>.$2"
        )
      : d.documentPath,
    id: d.id ? "<id>" : d.id,
  }));
}

// ---- driving the form --------------------------------------------------------------------------------------------------

/** What the screen shows in every box, list and check box of the form, as lines "id: value". */
export async function formText(page: Page) {
  const ids = await page
    .locator(".form-content [id]:is(input, textarea, select)")
    .evaluateAll((all) =>
      all
        .map((el) => (el as HTMLElement).id)
        .filter((id) => !id.startsWith("documentFile-"))
    );
  const lines: string[] = [];
  for (const id of ids) {
    const el = page.locator(`#${id}`);
    const type = await el.getAttribute("type");
    const tag = await el.evaluate((e) => e.tagName);
    lines.push(
      `${id}: ${
        type === "checkbox"
          ? (await el.isChecked())
            ? "[x]"
            : "[ ]"
          : tag === "SELECT"
            ? (await el.locator("option:checked").innerText()).trim()
            : await el.inputValue()
      }`
    );
  }
  return lines.join("\n") + "\n";
}

/** Types into a box (text, number, date). */
export async function fill(page: Page, id: string, value: string) {
  await page.locator(`#${id}`).fill(value);
}

/** Chooses an option of a native dropdown by its value. */
export async function choose(page: Page, id: string, value: string) {
  await page.locator(`#${id}`).selectOption(value);
}

export const nextButton = (page: Page): Locator =>
  page.locator('.form-navigation button.primary[type="button"]');

/** A small valid PDF to upload. */
export const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R/Size 4>>\n%%EOF\n",
  "latin1"
);
