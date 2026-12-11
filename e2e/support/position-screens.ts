// Helpers for the Positions journeys (R-8): what the seed holds, the requests the position screens send (made visible so
// the journeys can compare the body the browser sent with one written by hand), rows made through the server to open
// for editing, the messages the test server recorded, and a sweep that puts the database back.
//
// The expected request bodies are written by hand in the specs (never copied from a run). The form is driven with the
// helpers of the Clients journeys (`client-screens.ts`): its dropdowns, boxes and check boxes work the same way.
import { readFileSync } from "node:fs";
import { expect, type Page, type Request } from "@playwright/test";
import { putBackPositionWrites } from "../../server/tests/support/put-back.mjs";
import { localStack } from "../../server/tests/support/stack.mjs";

import {
  pick,
  shown,
  tick,
  type as typeInto,
  type FormValues,
} from "./client-screens";

export {
  answered,
  bodyOf,
  pick,
  shown,
  tick,
  type FormValues,
} from "./client-screens";

const uid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const CLIENT = {
  northwind: uid(21), // short code NW, next position code NW004
  quebec: uid(22), // QL
  pacific: uid(23), // PW
  prairie: uid(24), // PF
};
/** The six seeded positions (tests/seed/data.sql). */
export const POSITION = {
  warehouse: uid(31), // NW001, Northwind, 20 / 35, three assigned
  forklift: uid(32), // NW002, overtime, no end date, one assigned
  training: uid(33), // NW003, subcategory (not in the default list)
  driver: uid(34), // QL001, premium pay, Quebec
  loader: uid(35), // PW001, Vancouver, no end date
  lineCook: uid(36), // PF001, ended
};
/** The seeded drafts: the recruiter's, the recruiter manager's (almost empty) and the admin's. */
export const DRAFT = {
  recruiter: uid(3001),
  manager: uid(3002),
  admin: uid(3003),
};
export const PEOPLE = {
  sin: uid(11),
  cash: uid(12),
  hybrid: uid(13),
  corp: uid(14),
  hybridEt: uid(15),
};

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

// ---- the database: put back what a journey wrote -------------------------------------------------------------------

/**
 * Puts the database back: removes every position, assignment and draft that is not the seed's, what the server logged
 * for them and the last-activity dates (`server/tests/support/put-back.mjs`). The server logs after it has answered, so
 * it waits a moment first.
 */
export async function sweepPositions() {
  await new Promise((r) => setTimeout(r, 600));
  putBackPositionWrites(stack.dbUrl);
}

/** Every position row that is not a seeded one, oldest first. */
export async function savedPositions() {
  const seeded = Object.values(POSITION).join(",");
  const r = await rest(
    `/rest/v1/positions?id=not.in.(${seeded})&select=*&order=created_at.asc,subcategory_position.asc`
  );
  expect(r.status).toBe(200);
  return (await r.json()) as Array<Record<string, any>>;
}

export async function savedDrafts() {
  const seeded = Object.values(DRAFT).join(",");
  const r = await rest(
    `/rest/v1/position_drafts?id=not.in.(${seeded})&select=*&order=created_at.asc`
  );
  expect(r.status).toBe(200);
  return (await r.json()) as Array<Record<string, any>>;
}

export async function draftRow(id: string) {
  const r = await rest(`/rest/v1/position_drafts?id=eq.${id}&select=*`);
  expect(r.status).toBe(200);
  return ((await r.json()) as any[])[0] ?? null;
}

export async function positionRow(id: string) {
  const r = await rest(`/rest/v1/positions?id=eq.${id}&select=*`);
  expect(r.status).toBe(200);
  return ((await r.json()) as any[])[0] ?? null;
}

/** The assignments of one position, oldest first: who (a jobseeker's user id), the dates, the status. */
export async function assignmentsOf(positionId: string) {
  const r = await rest(
    `/rest/v1/position_candidate_assignments?position_id=eq.${positionId}&select=candidate_id,start_date,end_date,status&order=created_at.asc,candidate_id.asc`
  );
  expect(r.status).toBe(200);
  return (await r.json()) as Array<Record<string, any>>;
}

/** Writes columns of a row straight into a table (to hold what the server once stored, or an embedding). */
export async function patchRow(
  table: string,
  id: string,
  fields: Record<string, unknown>
) {
  const r = await rest(`/rest/v1/${table}?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify(fields),
  });
  if (r.status >= 300)
    throw new Error(`could not patch ${table}: ${await r.text()}`);
}

/** Gives rows made one after another a clear order in time (the list is ordered by `created_at`, newest first). */
export async function spreadCreatedAt(table: string, ids: string[]) {
  const start = Date.now();
  for (const [i, id] of ids.entries()) {
    await patchRow(table, id, {
      created_at: new Date(start + i * 1000).toISOString(),
      updated_at: new Date(start + i * 1000).toISOString(),
    });
  }
}

async function throughServer(
  path: string,
  body: Record<string, unknown>,
  method = "POST"
) {
  const { signIn } = await import("../../server/tests/seed/users.mjs");
  const token = await signIn(stack, "admin@example.test");
  const res = await fetch(`${process.env.E2E_SERVER_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  expect(res.status, await res.clone().text()).toBeLessThan(300);
  return res.json();
}

let payloadCounter = 0;

/** The body the Create Position form sends for an ordinary position (written by hand), with `over` applied. */
export function positionPayload(
  title: string,
  over: Record<string, unknown> = {}
) {
  return {
    client: CLIENT.northwind,
    title,
    positionCode: `R8${String(++payloadCounter).padStart(3, "0")}`,
    startDate: "2027-01-04",
    endDate: "2027-06-30",
    showOnJobPortal: false,
    stat: false,
    isSubcategory: false,
    description: "R8 journey position. Synthetic.",
    streetAddress: "8 Journey Street",
    city: "Toronto",
    province: "ON",
    postalCode: "M5V 0A8",
    employmentTerm: "Temporary",
    employmentType: "Full-time",
    positionCategory: "Warehouse",
    experience: "None",
    documentsRequired: { sin: true },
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
    notes: "R8 journey",
    ...over,
  };
}

/** Makes a position through the server like the page would (to open it for editing, to list it); returns the row. */
export async function createPositionThroughServer(
  title: string,
  over: Record<string, unknown> = {}
) {
  return (await throughServer("/api/positions", positionPayload(title, over)))
    .position as Record<string, any>;
}

/** Makes a draft the way the page does; returns it as the server shows it. */
export async function createDraftThroughServer(body: Record<string, unknown>) {
  return (await throughServer("/api/positions/draft", body)).draft as Record<
    string,
    any
  >;
}

/** Assigns a jobseeker through the server (no e-mail); returns the answer. */
export async function assignThroughServer(
  positionId: string,
  candidateId: string,
  over: Record<string, unknown> = {}
) {
  return throughServer(`/api/positions/${positionId}/assign`, {
    candidateId,
    startDate: "2027-01-04",
    endDate: "2027-06-30",
    sendEmail: false,
    ...over,
  });
}

// ---- the requests a screen sends -------------------------------------------------------------------------------------

export interface Calls {
  creates: Request[];
  updates: Request[];
  deletes: Request[];
  draftCreates: Request[];
  draftUpdates: Request[];
  draftDeletes: Request[];
  assigns: Request[];
  unassigns: Request[];
}

/** The position requests of a page, by kind. */
export function watchPositionCalls(page: Page): Calls {
  const calls: Calls = {
    creates: [],
    updates: [],
    deletes: [],
    draftCreates: [],
    draftUpdates: [],
    draftDeletes: [],
    assigns: [],
    unassigns: [],
  };
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    const m = r.method();
    if (m === "POST" && pathname === "/api/positions") calls.creates.push(r);
    else if (m === "POST" && pathname === "/api/positions/draft")
      calls.draftCreates.push(r);
    else if (m === "PUT" && /^\/api\/positions\/draft\/[^/]+$/.test(pathname))
      calls.draftUpdates.push(r);
    else if (
      m === "DELETE" &&
      /^\/api\/positions\/draft\/[^/]+$/.test(pathname)
    )
      calls.draftDeletes.push(r);
    else if (m === "POST" && /^\/api\/positions\/[^/]+\/assign$/.test(pathname))
      calls.assigns.push(r);
    else if (
      m === "DELETE" &&
      /^\/api\/positions\/[^/]+\/assign\/[^/]+$/.test(pathname)
    )
      calls.unassigns.push(r);
    else if (m === "PUT" && /^\/api\/positions\/[^/]+$/.test(pathname))
      calls.updates.push(r);
    else if (m === "DELETE" && /^\/api\/positions\/[^/]+$/.test(pathname))
      calls.deletes.push(r);
  });
  return calls;
}

/** The e-mails the test server recorded whose subject has a jobseeker's position in it: who, from, subject. */
export function assignmentMails() {
  const file = process.env.E2E_OUTBOUND_LOG;
  if (!file) throw new Error("the test server's message log is not known");
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l))
    .filter((e) => e.kind === "email")
    .map((e) => ({
      to: e.to as string[],
      from: e.from as string,
      subject: e.subject as string,
    }));
}

/** How many messages have been recorded so far (to count the new ones after an action). */
export const mailCount = () => assignmentMails().length;

/**
 * The messages recorded after `before` (a `mailCount()`): waits until `n` have arrived (the server sends after it has
 * answered), then a moment longer when `n` is 0 so that one that should not be sent has the chance to show up.
 */
export async function newMails(before: number, n: number) {
  await expect(async () => {
    expect(assignmentMails().length).toBeGreaterThanOrEqual(before + n);
  }).toPass({ timeout: 15_000 });
  if (n === 0) await new Promise((r) => setTimeout(r, 500));
  return assignmentMails().slice(before);
}

// ---- the words the screens use that a journey looks for, by language ------------------------------------------------------

export const WORDS = {
  en: {
    yes: "Yes",
    no: "No",
    cancel: "Cancel",
    searchId: "Search position ID...",
    searchDraftTitle: "Search title...",
    searchDraftClient: "Search client...",
    searchDraftCreator: "Search creator...",
    positionDeleted: "Position deleted successfully",
    deleteModalTitle: "Delete Position",
    createPosition: "Create Position",
    updatePosition: "Update Position",
    saveDraft: "Save Draft",
    discard: "Discard",
    endBeforeStart: "End date must be after start date",
  },
  fr: {
    yes: "Oui",
    no: "Non",
    cancel: "Annuler",
    searchId: "Rechercher un ID de poste...",
    searchDraftTitle: "Rechercher un titre...",
    searchDraftClient: "Rechercher un client...",
    searchDraftCreator: "Rechercher un créateur...",
    positionDeleted: "Poste supprimé avec succès",
    deleteModalTitle: "Supprimer le poste",
    createPosition: "Créer le poste",
    updatePosition: "Mettre à jour le poste",
    saveDraft: "Sauvegarder le brouillon",
    discard: "Rejeter",
    endBeforeStart: "La date de fin doit être après la date de début",
  },
} as const;

// ---- the title and subcategory lists the form's dropdowns read ----------------------------------------------------------

/** The titles and subcategory types the journeys choose from (the test database has no options of its own). */
export const OPTIONS = {
  position_title: ["R8 Journey Title", "R8 Other Title"],
  subcategory_position: ["R8 Training", "R8 Orientation", "R8 Safety"],
} as const;

export async function addOptions() {
  for (const [list_type, names] of Object.entries(OPTIONS)) {
    for (const [i, name] of names.entries()) {
      const r = await rest("/rest/v1/client_dropdown_options", {
        method: "POST",
        body: JSON.stringify({ list_type, name, display_order: i + 1 }),
      });
      if (r.status >= 300)
        throw new Error(`could not add an option: ${await r.text()}`);
    }
  }
}

export async function removeOptions() {
  const r = await rest("/rest/v1/client_dropdown_options?name=like.R8%25", {
    method: "DELETE",
  });
  if (r.status >= 300)
    throw new Error(`could not remove the options: ${await r.text()}`);
}

// ---- the vectors the matching function ranks by ------------------------------------------------------------------------

/** 1536 numbers (the size of the real embeddings); two different seeds point in different directions. */
export const vectorOf = (seed: number) =>
  `[${Array.from({ length: 1536 }, (_, i) => (i % 7 === seed % 7 ? 1 : 0.001 * (seed + 1))).join(",")}]`;

const PROFILE_IDS = [41, 42, 43, 44, 45].map(uid);

/**
 * Writes synthetic embeddings into the position and the four verified profiles so the matching function has something
 * to rank (the test database has no embedding queue, on purpose: nothing may call a vendor). `setEmbeddings(null)` takes
 * them out again.
 */
export async function setEmbeddings(positionId: string | null) {
  if (positionId)
    await patchRow("positions", positionId, { job_embedding: vectorOf(0) });
  for (const [i, id] of PROFILE_IDS.entries())
    await patchRow("jobseeker_profiles", id, {
      bio_embedding: positionId ? vectorOf(i) : null,
    });
}

// ---- driving the form --------------------------------------------------------------------------------------------------

/** The dropdowns of the position form, by field id (the others are boxes, dates or check boxes). */
export const POSITION_DROPDOWNS = new Set([
  "client",
  "title",
  "employmentTerm",
  "employmentType",
  "positionCategory",
  "experience",
  "payrateType",
]);

/** What the form's own options say on the French page, by the English value each one stores (titles and clients are data). */
export const FRENCH_OPTION_TEXT: Record<string, string> = {
  Permanent: "Permanent",
  Contract: "Contrat",
  Temporary: "Temporaire",
  "Full-time": "Temps plein",
  "Part-time": "Temps partiel",
  Casual: "Occasionnel",
  Driver: "Chauffeur",
  Warehouse: "Entrepôt",
  Forklifter: "Cariste",
  Office: "Bureau",
  Management: "Gestion",
  Sales: "Ventes",
  Technician: "Technicien",
  Other: "Autre",
  "0-6 Months": "0-6 mois",
  "6-12 Months": "6-12 mois",
  "1-2 Years": "1-2 ans",
  "2-3 Years": "2-3 ans",
  "3-4 Years": "3-4 ans",
  "4-5 Years": "4-5 ans",
  "5+ Years": "5+ ans",
  Hourly: "Horaire",
  Daily: "Quotidien",
  Monthly: "Mensuel",
  Salary: "Salaire",
};

/** Fills the form in the order of the screen: boxes typed, check boxes set, dropdowns chosen by text (in the page's language). */
export async function fillPosition(page: Page, values: FormValues) {
  const french =
    (await page.evaluate(() => document.documentElement.lang)) === "fr";
  for (const [id, value] of Object.entries(values)) {
    if (typeof value === "boolean") await tick(page, id, value);
    else if (POSITION_DROPDOWNS.has(id))
      await pick(
        page,
        id,
        french && typeof value === "string"
          ? (FRENCH_OPTION_TEXT[value] ?? value)
          : value
      );
    else await typeInto(page, id, String(value));
  }
}

/** What the screen shows in every box of the form, as lines "id: value" (dropdowns as the text they show). */
export async function formText(page: Page) {
  const ids = await page
    .locator("form.client-form [id]:is(input, textarea)")
    .evaluateAll((all) => all.map((el) => (el as HTMLElement).id));
  const lines: string[] = [];
  for (const id of ids) {
    const el = page.locator(`#${id}`);
    const kind = await el.getAttribute("type");
    lines.push(
      `${id}: ${kind === "checkbox" ? ((await el.isChecked()) ? "[x]" : "[ ]") : await el.inputValue()}`
    );
  }
  for (const id of POSITION_DROPDOWNS) {
    const group = page.locator(`.form-group:has(label[for="${id}"])`);
    if (await group.count())
      lines.push(
        `${id}: ${(await shown(page, id)).replace(/\s+/g, " ").trim()}`
      );
  }
  return lines.join("\n") + "\n";
}

/** Every message the form shows under a field or a section, in the order of the screen, as JSON lines. */
export async function formErrors(page: Page) {
  const texts = await page.locator(".client-form .form-error").allInnerTexts();
  return (
    JSON.stringify(
      texts.map((t) => t.replace(/\s+/g, " ").trim()),
      null,
      2
    ) + "\n"
  );
}

/**
 * Marks a jobseeker's account as having signed the employment agreement (the app holds a jobseeker on the agreement
 * page until it is, so a journey that needs the jobseeker's own pages borrows the mark and puts it back with `false`).
 */
export async function setAgreementSigned(userId: string, signed: boolean) {
  const r = await fetch(`${stack.apiUrl}/auth/v1/admin/users/${userId}`, {
    method: "PUT",
    headers: {
      apikey: stack.serviceKey,
      Authorization: `Bearer ${stack.serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_metadata: { employment_agreement_signed: signed ? true : null },
    }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
}
