// Helpers for the Clients journeys (R-6): what the seed holds, the requests the client screens send (the body of the
// save, the draft save, the delete), the form driven field by field like a person, rows made through the server to
// open for editing, and a sweep that puts the database back.
//
// The expected request bodies are written by hand in the specs (never copied from a run): every key and value the form
// sends is worked out from what the journey typed.
import {
  expect,
  type Locator,
  type Page,
  type Request,
} from "@playwright/test";
import { putBackClientWrites } from "../../server/tests/support/put-back.mjs";
import { localStack } from "../../server/tests/support/stack.mjs";

const uid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const CLIENT = {
  northwind: uid(21), // Ontario, CAD
  quebec: uid(22), // Quebec, CAD
  pacific: uid(23), // British Columbia, CAD
  prairie: uid(24), // Alberta, USD, not touched since September: inactive
};
const SEEDED_IDS = Object.values(CLIENT);

// ---- the database: put back what a journey wrote -------------------------------------------------------------------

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

/**
 * Puts the database back: removes every client that is not one of the four the seed made, every draft, what the server
 * logged for them, and the clients' last-activity dates (`server/tests/support/put-back.mjs`). The server logs after it
 * has answered, so it waits a moment first.
 */
export async function sweepClients() {
  await new Promise((r) => setTimeout(r, 600));
  putBackClientWrites(
    stack.dbUrl,
    `id NOT IN (${SEEDED_IDS.map((i) => `'${i}'`).join(", ")})`,
    "true"
  );
}

/** Every client row that is not a seeded one, oldest first. */
export async function savedClients() {
  const r = await rest(
    `/rest/v1/clients?id=not.in.(${SEEDED_IDS.join(",")})&select=*&order=created_at.asc`
  );
  expect(r.status).toBe(200);
  return (await r.json()) as Array<Record<string, any>>;
}

/** Writes columns of a client row straight into the table (to hold what the server once stored, e.g. a website with an HTML entity). */
export async function patchClientRow(
  id: string,
  fields: Record<string, unknown>
) {
  const r = await rest(`/rest/v1/clients?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify(fields),
  });
  if (r.status >= 300)
    throw new Error(`could not patch the client: ${await r.text()}`);
}

export async function savedDrafts() {
  const r = await rest(`/rest/v1/client_drafts?select=*&order=created_at.asc`);
  expect(r.status).toBe(200);
  return (await r.json()) as Array<Record<string, any>>;
}

/** Gives rows made one after another a clear order in time (the list is ordered by `created_at`, newest first). */
export async function spreadCreatedAt(table: string, ids: string[]) {
  const start = Date.now();
  for (const [i, id] of ids.entries()) {
    const r = await rest(`/rest/v1/${table}?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        created_at: new Date(start + i * 1000).toISOString(),
        updated_at: new Date(start + i * 1000).toISOString(),
      }),
    });
    if (r.status >= 300)
      throw new Error(`could not set created_at: ${await r.text()}`);
  }
}

async function throughServer(path: string, body: Record<string, unknown>) {
  const { signIn } = await import("../../server/tests/seed/users.mjs");
  const token = await signIn(stack, "admin@example.test");
  const res = await fetch(`${process.env.E2E_SERVER_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  expect(res.status, await res.clone().text()).toBe(201);
  return res.json();
}

/** Makes a client through the server like the page would (to open it for editing); returns its row as the server shows it. */
export async function createClientThroughServer(body: Record<string, unknown>) {
  return (await throughServer("/api/clients", body)).client as Record<
    string,
    any
  >;
}

/** Makes a draft the way the page does; returns it as the server shows it. */
export async function createDraftThroughServer(body: Record<string, unknown>) {
  return (await throughServer("/api/clients/draft", body)).draft as Record<
    string,
    any
  >;
}

// ---- the requests a screen sends -------------------------------------------------------------------------------------

export interface Calls {
  creates: Request[];
  updates: Request[];
  draftCreates: Request[];
  draftUpdates: Request[];
  deletes: Request[];
  draftDeletes: Request[];
}

/** The client requests of a page, by kind. */
export function watchClientCalls(page: Page): Calls {
  const calls: Calls = {
    creates: [],
    updates: [],
    draftCreates: [],
    draftUpdates: [],
    deletes: [],
    draftDeletes: [],
  };
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    const m = r.method();
    if (m === "POST" && pathname === "/api/clients") calls.creates.push(r);
    else if (m === "POST" && pathname === "/api/clients/draft")
      calls.draftCreates.push(r);
    else if (m === "PUT" && /^\/api\/clients\/draft\/[^/]+$/.test(pathname))
      calls.draftUpdates.push(r);
    else if (m === "PUT" && /^\/api\/clients\/[^/]+$/.test(pathname))
      calls.updates.push(r);
    else if (m === "DELETE" && /^\/api\/clients\/draft\/[^/]+$/.test(pathname))
      calls.draftDeletes.push(r);
    else if (m === "DELETE" && /^\/api\/clients\/[^/]+$/.test(pathname))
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

// ---- driving the form --------------------------------------------------------------------------------------------------

/** The field group of the form whose label points at `id`. */
const group = (page: Page, id: string): Locator =>
  page.locator(`.form-group:has(label[for="${id}"])`);

/** Types into a text field or the text area. */
export async function type(page: Page, id: string, value: string) {
  await page.locator(`#${id}`).fill(value);
}

/** Ticks or clears a check box. */
export async function tick(page: Page, id: string, on = true) {
  await page.locator(`#${id}`).setChecked(on);
}

/** Chooses an option of a dropdown by the text inside it (waits for the list to be loaded). */
export async function pick(page: Page, id: string, label: string | RegExp) {
  const dropdown = group(page, id).locator(".custom-dropdown");
  const menu = dropdown.locator(".custom-dropdown-menu");
  const options = menu.locator(".custom-dropdown-option");
  await expect(async () => {
    if (!(await menu.isVisible()))
      await dropdown.locator(".custom-dropdown-trigger").click();
    await expect(options.first()).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  await options.filter({ hasText: label }).first().click();
  await expect(menu).toBeHidden();
}

/** What a dropdown shows as chosen. */
export const shown = (page: Page, id: string) =>
  group(page, id).locator(".custom-dropdown-trigger").innerText();

export interface FormValues {
  [id: string]: string | boolean | RegExp;
}

/** The dropdowns of the form, by field id. */
export const DROPDOWNS = new Set([
  "listName",
  "clientManager",
  "clientRep",
  "salesPerson",
  "accountingPerson",
  "accountingManager",
  "currency",
  "workProvince",
  "invoiceLanguage",
  "province1",
  "province2",
  "province3",
  "preferredPaymentMethod",
  "terms",
  "payCycle",
]);

const INVOICE_LANGUAGE_IN_FRENCH: Record<string, string> = {
  English: "Anglais",
  French: "Français",
};

/** Fills the form in the order of the screen: text fields typed, check boxes set, dropdowns chosen by text. */
export async function fillForm(page: Page, values: FormValues) {
  for (const [id, value] of Object.entries(values)) {
    if (typeof value === "boolean") await tick(page, id, value);
    else if (id === "invoiceLanguage" && typeof value === "string")
      // the dropdown shows the language's name in the language of the screen and sends it in English
      await pick(
        page,
        id,
        new RegExp(`^(${value}|${INVOICE_LANGUAGE_IN_FRENCH[value] ?? value})$`)
      );
    else if (DROPDOWNS.has(id)) await pick(page, id, value);
    else await type(page, id, String(value));
  }
}

/** What the screen shows in every field of the form, as lines "id: value" (dropdowns as the text they show). */
export async function formText(page: Page) {
  const ids = await page
    .locator(".client-form [id]:is(input, textarea)")
    .evaluateAll((all) => all.map((el) => (el as HTMLElement).id));
  const lines: string[] = [];
  for (const id of ids) {
    const el = page.locator(`#${id}`);
    const type = await el.getAttribute("type");
    lines.push(
      `${id}: ${type === "checkbox" ? ((await el.isChecked()) ? "[x]" : "[ ]") : await el.inputValue()}`
    );
  }
  for (const id of DROPDOWNS) {
    if (await group(page, id).count())
      lines.push(
        `${id}: ${(await shown(page, id)).replace(/\s+/g, " ").trim()}`
      );
  }
  return lines.join("\n") + "\n";
}

/** Every message under a field of the form, as `{ field label: message }` lines, in the order of the screen. */
export async function fieldErrors(page: Page) {
  const out = await page
    .locator(".form-group:has(.form-error)")
    .evaluateAll((all) =>
      all.map((g) => {
        const label =
          (g.querySelector("label") as HTMLElement | null)?.innerText ?? "?";
        const messages = Array.from(g.querySelectorAll(".form-error")).map(
          (e) => (e as HTMLElement).innerText
        );
        return `${label.replace(/\s+/g, " ").trim()}: ${messages.join(" / ")}`;
      })
    );
  return JSON.stringify(out, null, 2) + "\n";
}

// ---- the words the screens use that a journey looks for, by language ------------------------------------------------------

/** What the journeys of the client screens find buttons, boxes and messages by (the same text as the locale files). */
export const WORDS = {
  en: {
    searchCode: "Search code...",
    deleteClient: "Delete client",
    deleteClientConfirm: "Delete Client",
    deleteClientText: 'delete the client "R6 Delete Me"',
    clientDeleted: 'Client "R6 Delete Me" deleted successfully.',
    cancel: "Cancel",
    searchCompanyName: "Search company name...",
    searchShortCode: "Search short code...",
    searchListName: "Search list name...",
    searchContactPerson: "Search contact person...",
    deleteDraft: "Delete draft",
    deleteDraftConfirm: "Delete Draft",
    deleteDraftText: 'for "R6 Draft Alpha"',
    editDraft: "Edit draft",
    saveDraft: /Save Draft/,
    shortCodeMin: "at least 2",
    yes: "Yes",
    no: "No",
  },
  fr: {
    searchCode: "Rechercher un code...",
    deleteClient: "Supprimer le client",
    deleteClientConfirm: "Supprimer le client",
    deleteClientText: "supprimer le client « R6 Delete Me »",
    clientDeleted: "Client « R6 Delete Me » supprimé avec succès.",
    cancel: "Annuler",
    searchCompanyName: "Rechercher un nom d'entreprise...",
    searchShortCode: "Rechercher un code court...",
    searchListName: "Rechercher un nom de liste...",
    searchContactPerson: "Rechercher une personne-ressource...",
    deleteDraft: "Supprimer le brouillon",
    deleteDraftConfirm: "Supprimer le brouillon",
    deleteDraftText: "pour « R6 Draft Alpha »",
    editDraft: "Modifier le brouillon",
    saveDraft: /Enregistrer le brouillon/,
    shortCodeMin: "au moins 2",
    yes: "Oui",
    no: "Non",
  },
} as const;
