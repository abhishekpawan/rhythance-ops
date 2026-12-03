// Helpers for the Consent journeys (R-7): what the seed holds, the requests the consent screens send (made visible so
// the journeys can compare the body the browser sent with one written by hand), rows made straight in the table for the
// journeys that need their own, the English and French words the journeys look for, and a sweep that puts the database
// and the bucket back.
//
// The expected request bodies are written by hand in the specs (never copied from a run).
import {
  expect,
  type Locator,
  type Page,
  type Request,
} from "@playwright/test";
import { putBackConsentWrites } from "../../server/tests/support/put-back.mjs";
import { localStack } from "../../server/tests/support/stack.mjs";
import { CONSENT, STAFF } from "../../server/tests/seed/ids.mjs";
import { onePagePdf } from "../../server/tests/seed/documents.mjs";

export { CONSENT, onePagePdf };

export const PEOPLE = {
  sin: "00000000-0000-4000-8000-000000000041",
  cash: "00000000-0000-4000-8000-000000000042",
  hybrid: "00000000-0000-4000-8000-000000000043",
  corp: "00000000-0000-4000-8000-000000000044",
  hybridEt: "00000000-0000-4000-8000-000000000045",
  northwind: "00000000-0000-4000-8000-000000000021",
  pacific: "00000000-0000-4000-8000-000000000023",
};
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

const stack = localStack();
const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${stack.apiUrl}${path}`, {
    ...init,
    headers: {
      apikey: stack.serviceKey,
      Authorization: `Bearer ${stack.serviceKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.headers as Record<string, string>),
    },
  });

// ---- the database and the bucket: making rows, reading them, putting back ---------------------------------------------

async function removeUnder(prefix: string, foldersOnly = false) {
  const listed = await fetch(
    `${stack.apiUrl}/storage/v1/object/list/consent-documents`,
    {
      method: "POST",
      headers: {
        apikey: stack.serviceKey,
        Authorization: `Bearer ${stack.serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefix, limit: 1000 }),
    }
  );
  if (listed.status !== 200) return;
  for (const item of (await listed.json()) as Array<{
    name: string;
    id: string | null;
  }>) {
    const path = `${prefix}/${item.name}`;
    if (item.id === null) await removeUnder(path);
    else if (!foldersOnly)
      await fetch(`${stack.apiUrl}/storage/v1/object/consent-documents`, {
        method: "DELETE",
        headers: {
          apikey: stack.serviceKey,
          Authorization: `Bearer ${stack.serviceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prefixes: [path] }),
      });
  }
}

/**
 * Puts the database and the bucket back: every document, template and record that is not the seed's, what the server
 * logged for them, the files a journey uploaded (under the super admin's id) and the signed copies in folders of
 * `filled-consents/` (the seed's own signed copy is a file there and stays), and the marks the onboarding journey set on
 * the sign-up account. The server logs after it has answered, so it waits a moment first.
 */
export async function sweepConsent() {
  await new Promise((r) => setTimeout(r, 600));
  putBackConsentWrites(stack.dbUrl);
  await removeUnder(STAFF.superadmin.id);
  await removeUnder(STAFF.admin.id);
  await removeUnder("filled-consents", true);
}

export async function insertDocument(over: Record<string, unknown> = {}) {
  const r = await rest("/rest/v1/consent_documents", {
    method: "POST",
    body: JSON.stringify({
      file_name: "R7 journey.pdf",
      file_path: "originals/test-consent.pdf",
      uploaded_by: STAFF.recruiter.id,
      ...over,
    }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as any[])[0] as Record<string, any>;
}

let tokens = 0;
export async function insertRecord(
  documentId: string,
  over: Record<string, unknown> = {}
) {
  const r = await rest("/rest/v1/consent_records", {
    method: "POST",
    body: JSON.stringify({
      document_id: documentId,
      consentable_id: PEOPLE.sin,
      consentable_type: "jobseeker_profile",
      status: "pending",
      consent_token: `r7-journey-token-${++tokens}`,
      ...over,
    }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as any[])[0] as Record<string, any>;
}

export async function insertTemplate(over: Record<string, unknown> = {}) {
  const r = await rest("/rest/v1/consent_document_templates", {
    method: "POST",
    body: JSON.stringify({
      template_name: "R7 journey template",
      file_name: "autofill-agreement.pdf",
      file_path: "originals/autofill-agreement.pdf",
      field_mappings: FIELDS,
      created_by: STAFF.superadmin.id,
      ...over,
    }),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as any[])[0] as Record<string, any>;
}

/** Changes rows straight in the table (a journey that needs the document switched off, or the record signed, mid-way). */
export async function patchRows(
  table: string,
  query: string,
  body: Record<string, unknown>
) {
  const r = await rest(`/rest/v1/${table}?${query}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  expect(r.status, await r.clone().text()).toBeLessThan(300);
}

export async function rows(table: string, query = "select=*") {
  const r = await rest(`/rest/v1/${table}?${query}`);
  expect(r.status).toBe(200);
  return (await r.json()) as Array<Record<string, any>>;
}

/** Everything the database holds that is not the seed's, per table: the proof a journey made (or did not make) rows. */
export async function madeRows() {
  const ids = (list: string[]) => `(${list.join(",")})`;
  const T = Object.values(CONSENT.templates);
  const D = Object.values(CONSENT.documents);
  const R = Object.values(CONSENT.records).map((r) => r.id);
  return {
    templates: await rows(
      "consent_document_templates",
      `id=not.in.${ids(T)}&select=*&order=created_at.asc`
    ),
    documents: await rows(
      "consent_documents",
      `id=not.in.${ids(D)}&select=*&order=created_at.asc`
    ),
    records: await rows(
      "consent_records",
      `id=not.in.${ids(R)}&select=*&order=consentable_id.asc`
    ),
  };
}

/** The sign-up jobseeker's id (made by open sign-up, so the id is not fixed). */
async function signupUserId() {
  const r = await fetch(`${stack.apiUrl}/auth/v1/admin/users?per_page=200`, {
    headers: {
      apikey: stack.serviceKey,
      Authorization: `Bearer ${stack.serviceKey}`,
    },
  });
  const user = ((await r.json()).users as any[]).find(
    (u) => u.email === "jobseeker.signup@example.test"
  );
  expect(user).toBeTruthy();
  return user.id as string;
}
export { signupUserId };

/** Takes `employment_agreement_signed` off an account again (a null deletes the key of the metadata). */
export async function unsign(userId: string) {
  const r = await fetch(`${stack.apiUrl}/auth/v1/admin/users/${userId}`, {
    method: "PUT",
    headers: {
      apikey: stack.serviceKey,
      Authorization: `Bearer ${stack.serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_metadata: { employment_agreement_signed: null },
    }),
  });
  expect(r.status).toBe(200);
}

// ---- the requests of the screens -------------------------------------------------------------------------------------

export interface Calls {
  requests: Request[];
  resends: Request[];
  templateCreates: Request[];
  templateDeletes: Request[];
  submits: Request[];
}

/** The consent requests that write, by kind. */
export function watchConsentCalls(page: Page): Calls {
  const calls: Calls = {
    requests: [],
    resends: [],
    templateCreates: [],
    templateDeletes: [],
    submits: [],
  };
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    const m = r.method();
    if (m === "POST" && pathname === "/api/consent/request")
      calls.requests.push(r);
    else if (m === "POST" && pathname === "/api/consent/resend")
      calls.resends.push(r);
    else if (m === "POST" && pathname === "/api/consent/templates")
      calls.templateCreates.push(r);
    else if (m === "DELETE" && pathname.startsWith("/api/consent/templates/"))
      calls.templateDeletes.push(r);
    else if (m === "POST" && pathname === "/api/consent/submit")
      calls.submits.push(r);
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
export const bodyOf = (r: Request) => r.postDataJSON() as Record<string, any>;

// ---- words ----------------------------------------------------------------------------------------------------------

/**
 * The words a journey checks on a screen, per language, in one table (selectors never hold words: they use ids and
 * classes). Taken from client/src/contexts/language/locales.
 */
export const WORDS = {
  en: { signed: "Consent Provided", title: "Digital Consent Request" },
  fr: {
    signed: "Consentement fourni",
    title: "Demande de consentement numérique",
  },
} as const;

/** Text of the first element that matches, as lines (one per text block), whitespace squashed. */
export async function textOf(locator: Locator) {
  const raw = await locator.first().innerText();
  return (
    raw
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("\n") + "\n"
  );
}
