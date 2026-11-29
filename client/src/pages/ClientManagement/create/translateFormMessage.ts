export type FormT = (
  key: string,
  interpolations?: Record<string, string | number>
) => string;

/**
 * The check in `clientFormSchema.ts` words its messages in English (unit tests pin those exact words), so the
 * translation happens when a message is shown: each English message maps to its `clientForm.errors.*` key. "Required"
 * is the check's own answer for a dropdown field nobody has picked yet.
 */
export const FORM_MESSAGE_KEYS: Record<string, string> = {
  Required: "clientForm.errors.required",
  "Company name is required": "clientForm.errors.companyNameRequired",
  "Billing name is required": "clientForm.errors.billingNameRequired",
  "Short code must be at least 2 characters": "clientForm.errors.shortCodeMin",
  "Short code must be 5 characters or less": "clientForm.errors.shortCodeMax",
  "Must be a valid URL": "clientForm.errors.invalidUrl",
  "Work province is required": "clientForm.errors.workProvinceRequired",
  "WSIB code must be 1 letter followed by 1 number (e.g., A1)":
    "clientForm.errors.wsibCodeFormat",
  "Contact person name is required":
    "clientForm.errors.contactPersonNameRequired",
  "Valid email is required": "clientForm.errors.validEmailRequired",
  "Mobile number is required": "clientForm.errors.mobileRequired",
  "Street address is required": "clientForm.errors.streetAddressRequired",
  "City is required": "clientForm.errors.cityRequired",
  "Province is required": "clientForm.errors.provinceRequired",
  "Postal code is required": "clientForm.errors.postalCodeRequired",
  "Payment method is required": "clientForm.errors.paymentMethodRequired",
  "Terms are required": "clientForm.errors.termsRequired",
  "Pay cycle is required": "clientForm.errors.payCycleRequired",
  "Credit limit is required": "clientForm.errors.creditLimitRequired",
};

/** The message to show under a field: translated when it is one of the check's, as it came otherwise. */
export function translateFormMessage(
  t: FormT,
  message: string | undefined
): string | undefined {
  if (message === undefined) return undefined;
  const key = Object.prototype.hasOwnProperty.call(FORM_MESSAGE_KEYS, message)
    ? FORM_MESSAGE_KEYS[message]
    : undefined;
  return key ? t(key) : message;
}
