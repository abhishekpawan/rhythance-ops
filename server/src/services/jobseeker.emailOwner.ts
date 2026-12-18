import { supabaseAdmin } from "./jobseeker.client.js";

// Who already holds an e-mail address: a profile, or a draft of the Create Profile form. The staff draft routes (create and
// update, which refuse a taken address with a 409) and the e-mail availability check of the form ask the same two questions
// (written four times before R-9b, inbox 179).

export const PROFILE_WITH_EMAIL_EXISTS =
  "A jobseeker profile already exists with this email. Please use a different email.";
export const DRAFT_WITH_EMAIL_EXISTS =
  "A draft with this email already exists.";

/** The id of the profile with this e-mail, or the error of the lookup. */
export async function profileWithEmail(email: string) {
  const { data, error } = await supabaseAdmin
    .from("jobseeker_profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();
  return { id: data?.id as string | undefined, error };
}

/** The id of the draft with this e-mail (the draft `exceptDraftId` is left out: a draft keeps its own address), or the error of the lookup. */
export async function draftWithEmail(email: string, exceptDraftId?: string) {
  let query = supabaseAdmin
    .from("jobseeker_profile_drafts")
    .select("id")
    .eq("email", email);
  if (exceptDraftId) query = query.neq("id", exceptDraftId);
  const { data, error } = await query.maybeSingle();
  return { id: data?.id as string | undefined, error };
}

/**
 * The 409 answer of a staff draft save for an address a profile or another draft holds, or null when it is free. A lookup that
 * fails is logged and does not stop the save (as before).
 */
export async function emailTakenAnswer(email: string, exceptDraftId?: string) {
  const profile = await profileWithEmail(email);
  if (profile.error) {
    console.error("Error checking email existence in profiles:", profile.error);
  } else if (profile.id) {
    return {
      error: PROFILE_WITH_EMAIL_EXISTS,
      existingProfileId: profile.id,
    };
  }
  const draft = await draftWithEmail(email, exceptDraftId);
  if (draft.error) {
    console.error("Error checking email existence in drafts:", draft.error);
  } else if (draft.id) {
    return { error: DRAFT_WITH_EMAIL_EXISTS, existingDraftId: draft.id };
  }
  return null;
}
