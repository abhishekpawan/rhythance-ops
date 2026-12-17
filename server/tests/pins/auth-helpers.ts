// Helpers for the R-10 pins (Auth and users): accounts a test makes for itself (fixed addresses, so the snapshots read
// the same on every run), tokens, the answers with run-time values masked, and the recorders of the test servers.
// Nothing here can reach a real inbox or phone: SendGrid and Twilio are stand-ins that write to a file, and the local
// auth service has no mail server.
import { readFileSync } from "node:fs";
import { expect, inject } from "vitest";
import { freshToken, PASSWORD, server, stack, supabase } from "../support/api";
import { pin as pinSettled } from "./module-helpers";

export const service = () => ({
  token: stack().serviceKey,
  key: stack().serviceKey,
});

export type Kind = "admin" | "recruiter" | "jobseeker";

export interface Made {
  id: string;
  email: string;
  token: () => Promise<string>;
}

export interface MakeOptions {
  /** the part before @example.test; the same on every run */
  label: string;
  type: Kind;
  roles?: string[];
  name?: string;
  confirmed?: boolean;
  /** `app_metadata.twofa_phone`: the number the sign-in code goes to */
  pinnedPhone?: string;
  /** `user_metadata.phoneNumber`: the number the person can edit */
  profilePhone?: string;
  userMetadata?: Record<string, unknown>;
  appMetadata?: Record<string, unknown>;
}

const adminUsers = (method: string, path = "", body?: unknown) =>
  supabase(`/auth/v1/admin/users${path}`, { ...service(), method, body });

/** Removes an account made by an earlier run that failed half way, then makes it. */
export async function make(o: MakeOptions): Promise<Made> {
  const email = `${o.label}@example.test`;
  const all = await adminUsers("GET", "?per_page=1000");
  for (const u of all.json.users ?? []) {
    if (u.email === email) await adminUsers("DELETE", `/${u.id}`);
  }
  const roles = o.roles ?? (o.type === "recruiter" ? ["recruiter"] : []);
  const r = await adminUsers("POST", "", {
    email,
    password: PASSWORD,
    email_confirm: o.confirmed ?? true,
    app_metadata: {
      user_type: o.type,
      user_role: roles,
      ...(o.pinnedPhone ? { twofa_phone: o.pinnedPhone } : {}),
      ...o.appMetadata,
    },
    user_metadata: {
      name: o.name ?? o.label,
      user_type: o.type,
      user_role: roles,
      ...(o.profilePhone ? { phoneNumber: o.profilePhone } : {}),
      ...o.userMetadata,
    },
  });
  expect(r.status, r.text).toBeLessThan(300);
  return { id: r.json.id, email, token: () => freshToken(email) };
}

export const remove = async (...accounts: Array<Made | undefined>) => {
  for (const a of accounts) if (a) await adminUsers("DELETE", `/${a.id}`);
};

/** The account as the auth service stores it (service key). */
export const readAccount = async (id: string) =>
  (await adminUsers("GET", `/${id}`)).json;

/** An account by address, or undefined. */
export async function findByEmail(email: string) {
  const all = await adminUsers("GET", "?per_page=1000");
  return (all.json.users ?? []).find((u: any) => u.email === email);
}

/** Removes every account with one of these addresses (a test that signs people up). */
export async function removeByEmail(...emails: string[]) {
  const all = await adminUsers("GET", "?per_page=1000");
  for (const u of all.json.users ?? []) {
    if (emails.includes(u.email)) await adminUsers("DELETE", `/${u.id}`);
  }
}

/** A staff or jobseeker token for an account made here, as the Authorization header value of `server()`. */
export const call = (
  path: string,
  opts: { token?: string; method?: string; body?: unknown } = {}
) => server(path, { method: "POST", ...opts });

const JWT = /^eyJ[\w-]+\.[\w-]+\.[\w-]*$/;
// the auth service writes nanoseconds (nine digits), which `normalise` does not mask; every stamp here is run-time
const STAMP = /\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)/g;

/**
 * An answer with what changes on every run replaced: the access and refresh tokens, `expires_at`, the account's
 * own ids and stamps are masked by `pin` (ids and timestamps).
 */
export function scrub(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value, (k, v) => {
      // set on the seeded jobseekers by a database trigger (until migration 043) or by the seed (after it): not recorded
      if (k === "hasProfile") return undefined;
      if (k === "expires_at" && typeof v === "number") return "<number>";
      // tests/access/by-role.test.ts removes the bookkeeper's manager, which leaves `{ manager_id: null }` behind when
      // it ran before this file: an empty hierarchy is not part of what the pins record
      if (
        k === "hierarchy" &&
        v &&
        typeof v === "object" &&
        Object.keys(v).length === 1 &&
        v.manager_id === null
      )
        return undefined;
      if (typeof v === "string" && JWT.test(v)) return "<jwt>";
      if (typeof v === "string") return v.replace(STAMP, "<timestamp>");
      if (k === "refresh_token" && typeof v === "string") return "<token>";
      return v;
    })
  );
}

/** Stores a value as a snapshot file with the tokens and every timestamp masked. */
export const pin = (dir: string, n: number, name: string, value: unknown) =>
  pinSettled(dir, n, name, scrub(value));

/** Stores an answer (status and body) as a snapshot file, with the tokens masked. */
export const pinReply = (
  dir: string,
  n: number,
  name: string,
  r: { status: number; json: unknown; text: string }
) => pin(dir, n, name, { status: r.status, body: r.json ?? r.text });

/** What the test server's stand-ins recorded, as objects (one per message or refused connection). */
export const recorded = (file: string = inject("outboundLog")) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as Record<string, any>);

export const countOf = (kind: string, file?: string) =>
  recorded(file).filter((e) => e.kind === kind).length;

/** The messages recorded after the first `from` lines of the file. */
export const newLines = (from: number, file?: string) =>
  recorded(file).slice(from);

/** A phone number no other test uses: +1 555 558 0nnn, counted up through the run (a fresh server counts again). */
let counter = 0;
export const freshNumber = () =>
  `+15555580${String(++counter).padStart(3, "0")}`;

/** The recorded lines (messages and refused connections) of the default test server so far. */
export const outboundLines = () => recorded();
