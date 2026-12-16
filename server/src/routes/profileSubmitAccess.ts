import { getResolvedUserRoles } from "../middleware/auth.js";
import { withTrustedRoles } from "../utils/trustedRoles.js";
import { withoutStaffOnlyFields } from "../utils/jobseekerStaffFields.js";
import { isJobseekerWriter } from "./jobseekerAccess.js";

type User = Parameters<typeof isJobseekerWriter>[0];

/** The address as the server compares it: trimmed and lower case. */
export const normalizeEmail = (email: unknown): string =>
  String(email ?? "")
    .trim()
    .toLowerCase();

/** A signed-in account that is a jobseeker and nothing else. */
export function isJobseekerUser(user: User): boolean {
  const roles = getResolvedUserRoles(user);
  return roles.length === 1 && roles[0] === "jobseeker";
}

/**
 * Who is calling a route that works with a profile's e-mail address (submit, check-email): "staff" for the roles that may
 * create profiles (any address), "owner" for a jobseeker asking about their own address, null for everyone else.
 */
export function addressCaller(
  user: User,
  address: unknown
): "staff" | "owner" | null {
  if (isJobseekerWriter(user)) return "staff";
  const own = normalizeEmail(user?.email);
  if (isJobseekerUser(user) && own !== "" && normalizeEmail(address) === own) {
    return "owner";
  }
  return null;
}

/** What the jobseeker's own form leaves in the pay fields (prepareProfileDataForSubmission in ProfileCreate.tsx). */
const OWN_FORM_PAY_DEFAULTS = {
  payrateType: "Hourly",
  billRate: "0",
  payRate: "0",
  paymentMethod: "Cheque",
};

/** A jobseeker's own create: the staff-only fields are ignored and the pay fields hold what their form leaves (inbox 159). */
export function ownSubmitBody<T extends Record<string, unknown>>(body: T) {
  return { ...withoutStaffOnlyFields(body), ...OWN_FORM_PAY_DEFAULTS };
}

/** Whether a sign-in account found by e-mail (the auth admin's user) is a jobseeker account and no staff account. */
export function isJobseekerAuthUser(authUser: {
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
}): boolean {
  return isJobseekerUser(withTrustedRoles(authUser) as unknown as User);
}

// Random password for an account a staff member creates: at least one capital, one small letter and one digit.
export const generateSecurePassword = () => {
  // Ensure we have at least one of each required character type
  const uppercaseLetter = String.fromCharCode(
    65 + Math.floor(Math.random() * 26)
  ); // A-Z
  const lowercaseLetter = String.fromCharCode(
    97 + Math.floor(Math.random() * 26)
  ); // a-z
  const number = Math.floor(Math.random() * 10).toString(); // 0-9

  // Generate 5 more random characters (can be any of uppercase, lowercase, or numbers)
  const remainingLength = 5;
  let remainingChars = "";
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

  for (let i = 0; i < remainingLength; i++) {
    remainingChars += characters.charAt(
      Math.floor(Math.random() * characters.length)
    );
  }

  // Combine all parts and shuffle
  const unshuffled =
    uppercaseLetter + lowercaseLetter + number + remainingChars;
  const shuffled = unshuffled
    .split("")
    .sort(() => 0.5 - Math.random())
    .join("");

  return shuffled;
};
