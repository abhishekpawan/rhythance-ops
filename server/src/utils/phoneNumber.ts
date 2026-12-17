/** E.164 form with a leading '+', for external services (Twilio) and metadata. Spaces are removed. */
export const normalizeToE164 = (phone?: string) => {
  if (!phone) return phone;
  const trimmed = String(phone).replace(/\s+/g, "");
  return trimmed.startsWith("+") ? trimmed : `+${trimmed}`;
};

/** The digits only: the same number written with dashes, brackets or spaces counts as one. */
export const phoneDigits = (phone: unknown): string =>
  typeof phone === "string" ? phone.replace(/\D+/g, "") : "";

/**
 * The one stored and compared form of a phone number: "+" and the digits (E.164: a country code that does not
 * start with 0, 7 to 15 digits in all). Spaces, dashes, dots and brackets are dropped and a missing "+" is added
 * ("14165550100" and "+1 (416) 555-0100" both become "+14165550100"). Anything that is not a number gives null.
 */
export const parseE164 = (phone: unknown): string | null => {
  if (typeof phone !== "string") return null;
  const cleaned = phone.replace(/[\s\-.()]+/g, "");
  const withPlus = cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
  return /^\+[1-9]\d{6,14}$/.test(withPlus) ? withPlus : null;
};
