// Every account of the auth service, not just the first page of it (R-7b step 3, inbox 40).
//
// `supabase.auth.admin.listUsers()` with no page size returns only the first 50 accounts (GoTrue's default), so code that
// looks someone up in that list misses everyone after the 50th (CanHire has about 500 accounts). This reads the pages
// one after another until a short one.
//
// Used by the consent documents search by uploader. The two other places of inbox 40 (`routes/user.ts`, the invite
// "already exists" check, and `routes/authSignIn.ts`, the "email not confirmed" reply) can call it the same way:
// `const { data, error } = await listAllUsers(supabase);`.
import type { SupabaseClient, User } from "@supabase/supabase-js";

const PER_PAGE = 1000;
/** A stop for a runaway loop: 200 pages of 1,000 accounts. */
const MAX_PAGES = 200;

export async function listAllUsers(
  client: SupabaseClient
): Promise<
  | { data: { users: User[] }; error: null }
  | { data: { users: User[] }; error: Error }
> {
  const users: User[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, error } = await client.auth.admin.listUsers({
      page,
      perPage: PER_PAGE,
    });
    if (error) return { data: { users }, error };
    users.push(...data.users);
    if (data.users.length < PER_PAGE) break;
  }
  return { data: { users }, error: null };
}
