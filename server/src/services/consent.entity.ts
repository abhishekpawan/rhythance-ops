// Who a consent record is for: the name and e-mail of the client, the jobseeker or (when asked) the account behind it.
// The answer for a person that cannot be found, or a record of another type, is "Unknown" and no e-mail. Used by the
// view, submit, resend and record-list handlers and by the request mail (R-7b step 7; each copy used to be written out).
import { supabase } from "./consent.client.js";

export interface ConsentEntity {
  name: string;
  email: string;
}

/**
 * `includeUsers`: also look up a record made for an account (the jobseeker's own employment agreement). The view and
 * the submit handler do; the record list, the resend and the request mail never did, so a record for an account stays
 * "Unknown" there.
 */
export async function lookupConsentEntity(
  record: { consentable_type: string; consentable_id: string },
  options: { includeUsers?: boolean } = {}
): Promise<ConsentEntity> {
  let name = "Unknown";
  let email = "";

  try {
    if (record.consentable_type === "client") {
      const { data: client } = await supabase
        .from("clients")
        .select("company_name, email_address1")
        .eq("id", record.consentable_id)
        .single();

      if (client) {
        name = client.company_name;
        email = client.email_address1;
      }
    } else if (record.consentable_type === "jobseeker_profile") {
      const { data: jobseeker } = await supabase
        .from("jobseeker_profiles")
        .select("first_name, last_name, email")
        .eq("id", record.consentable_id)
        .single();

      if (jobseeker) {
        name = `${jobseeker.first_name} ${jobseeker.last_name}`;
        email = jobseeker.email;
      }
    } else if (options.includeUsers && record.consentable_type === "user") {
      const { data: userData } = await supabase.auth.admin.getUserById(
        record.consentable_id
      );
      if (userData?.user) {
        name =
          ((userData.user.user_metadata as Record<string, unknown>)
            ?.name as string) || "Unknown";
        email = userData.user.email || "";
      }
    }
  } catch (error) {
    console.error("Error fetching entity details:", error);
  }

  return { name, email };
}
