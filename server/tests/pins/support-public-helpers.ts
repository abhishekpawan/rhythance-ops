// Helpers for support-public-create.test.ts: calls to the public help form (a made-up address per call), the
// messages the server recorded, and the tickets as stored.
import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import { BASE, supportMails } from "./support-helpers";
import { serverUrl, stack, supabase } from "../support/api";

export const PATH = `${BASE}/public/tickets`;
export const SUPPORT_ADDRESS = "support@example.test"; // email.supportNotifyTo in the test seed

let nextIp = 1;
export const freshIp = () =>
  `10.20.${Math.floor(nextIp / 250)}.${(nextIp++ % 250) + 1}`;

export const valid = (over: Record<string, unknown> = {}) => ({
  name: "Ada Visitor",
  email: "Ada.Visitor@Example.test",
  message: "I cannot sign in\nThe phone code never arrives.",
  idempotencyKey: randomUUID(),
  locale: "en",
  ...over,
});

export async function post(body: unknown, ip: string = freshIp()) {
  const res = await fetch(`${serverUrl()}${PATH}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { status: res.status, json, text };
}

export const mailsSince = (start: number) => supportMails().slice(start);
export const start = () => supportMails().length;
const settleMails = () => new Promise((r) => setTimeout(r, 400));

export async function waitForMails(from: number, n: number) {
  const end = Date.now() + 8000;
  while (supportMails().length - from < n) {
    if (Date.now() > end)
      throw new Error(
        `expected ${n} messages, got ${supportMails().length - from}`
      );
    await new Promise((r) => setTimeout(r, 50));
  }
  await settleMails(); // and no more than that
}

export const brief = (m: Record<string, any>) => ({
  to: m.to,
  ...(m.cc.length ? { cc: m.cc } : {}),
  ...(m.replyTo ? { replyTo: m.replyTo } : {}),
  ...(m.asksReplyByEmail ? { asksReplyByEmail: true } : {}),
  subject: m.subject,
});

/** The stored ticket(s) with this visitor address, read as the service role. */
export async function stored(email: string) {
  const s = stack();
  const r = await supabase(
    `/rest/v1/support_tickets?requester_email=eq.${encodeURIComponent(email)}&select=*`,
    { token: s.serviceKey, key: s.serviceKey }
  );
  expect(r.status, r.text).toBe(200);
  return r.json as Array<Record<string, any>>;
}

/**
 * A ticket of a signed-in person, made straight in the database as the service role (the hourly ticket allowances of
 * the API are shared with the other support pin files). It sends nothing by itself.
 */
export async function normalTicket(idempotencyKey: string) {
  const s = stack();
  const r = await supabase("/rest/v1/rpc/support_create_ticket", {
    method: "POST",
    token: s.serviceKey,
    key: s.serviceKey,
    body: {
      p_requester_id: null,
      p_requester_name: "Normal Requester",
      p_requester_email: `normal-${randomUUID()}@example.test`,
      p_requester_roles: ["recruiter"],
      p_type: "bug",
      p_urgency: "annoying",
      p_title: "A normal ticket",
      p_description: "Scene: a normal ticket gets a normal reply",
      p_context: {},
      p_locale: "en",
      p_idempotency_key: idempotencyKey,
    },
  });
  expect(r.status, r.text).toBeLessThan(300);
  return r.json as { id: string };
}

export const kept = (t: Record<string, any>) => ({
  requester_id: t.requester_id,
  requester_name: t.requester_name,
  requester_email: t.requester_email,
  requester_roles: t.requester_roles,
  type: t.type,
  urgency: t.urgency,
  priority: t.priority,
  status: t.status,
  title: t.title,
  locale: t.locale,
  context: t.context,
});
