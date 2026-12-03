import { ConsentPublicError } from "../../../services/api/consent";

type Translate = (key: string) => string;

/** What the public consent endpoints say (English, in `error`) and the screen text for each, in both languages. */
const KNOWN: Record<string, string> = {
  "Invalid or expired consent token": "consent.invalidToken",
  "This consent document is no longer active": "consent.documentInactive",
  "Please provide a valid full name": "consent.nameInvalid",
  "Token and consented name are required": "consent.nameRequired",
  "Consent has already been provided for this document":
    "consent.alreadyProvided",
};

/** The server's answer to a failed call, when it said something. */
export const serverMessageOf = (err: unknown) =>
  err instanceof ConsentPublicError ? err.serverMessage : undefined;

/**
 * The text the signing page shows for a failed call: the screen's own words for the answers the server gives (a bad
 * link, a switched-off document, a refused name, a consent already given), otherwise the generic failure text.
 */
export function consentSigningMessage(
  err: unknown,
  t: Translate,
  fallbackKey: "consent.loadFailed" | "consent.submitFailed"
) {
  const said = serverMessageOf(err);
  return t((said && KNOWN[said]) || fallbackKey);
}

export const CONSENT_ALREADY_PROVIDED =
  "Consent has already been provided for this document";
