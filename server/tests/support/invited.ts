// An invited recruiter, made the way the portal makes one: `POST /api/users/invite-recruiter` as the admin, so the auth
// service itself marks the account as invited (`invited_at`, which the person cannot change). The invitation mail has
// nowhere to go here; the person's link session is stood in for by a password set through the admin API, so a test can
// sign the account in. Inbox 169: only such an account may pin its first phone number.
import { expect, inject } from "vitest";
import { freshToken, PASSWORD, server, staffEmails, supabase } from "./api";

export interface Invited {
  id: string;
  email: string;
  token: () => Promise<string>;
}

const adminUsers = (method: string, path = "", body?: unknown) => {
  const key = inject("stack").serviceKey;
  return supabase(`/auth/v1/admin/users${path}`, {
    key,
    token: key,
    method,
    body,
  });
};

export async function makeInvited(label: string): Promise<Invited> {
  const email = `${label}@example.test`;
  const all = await adminUsers("GET", "?per_page=1000");
  for (const u of all.json.users ?? []) {
    if (u.email === email) await adminUsers("DELETE", `/${u.id}`);
  }
  const invite = await server("/api/users/invite-recruiter", {
    method: "POST",
    token: await freshToken(staffEmails.admin),
    body: { email, name: label },
  });
  expect(invite.status, invite.text).toBe(200);
  const id = invite.json.user.id as string;
  const set = await adminUsers("PUT", `/${id}`, {
    password: PASSWORD,
    email_confirm: true,
  });
  expect(set.status, set.text).toBeLessThan(300);
  return { id, email, token: () => freshToken(email) };
}
