import { supabaseAdmin } from "./jobseeker.client.js";

// The people behind a draft's creator and updater ids, for the drafts list: shown on each row and matched by the list's
// creator and updater boxes (the lookup moved out of controllers/jobseeker.draftList.ts, inbox 43).

export interface DraftUser {
  id: string;
  email: string | undefined;
  name: string;
  userType: string;
  createdAt: string;
  updatedAt: string | undefined;
}

/**
 * Looks up each id not yet in `known` (the sign-in accounts) and adds it; an id that cannot be read stays out (or is
 * null when the lookup threw). Returns `known`.
 */
export async function loadDraftUsers(
  ids: string[],
  known: { [key: string]: DraftUser | null } = {}
) {
  for (const userId of ids) {
    if (userId in known) continue;
    try {
      const { data: userData, error: userError } =
        await supabaseAdmin.auth.admin.getUserById(userId);
      if (!userError && userData?.user) {
        const user = userData.user;
        known[userId] = {
          id: user.id,
          email: user.email,
          name:
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email?.split("@")[0] ||
            "Unknown",
          userType: user.user_metadata?.user_type || "Unknown",
          createdAt: user.created_at,
          updatedAt: user.updated_at,
        };
      }
    } catch (userFetchError) {
      console.error(`Error fetching user ${userId}:`, userFetchError);
      known[userId] = null;
    }
  }
  return known;
}
