/**
 * The values a jobseeker profile stores in English (a licence type, the experience level, the availability, how the person
 * is paid, a verification or consent status), as the page's language writes them. What is stored and sent stays the English
 * value whatever the language of the page (a dropdown's `value`); only the text on the screen is translated. A value this
 * file does not know (an old row, a typed one) is shown as it is.
 */

type OptionGroup =
  | "licenseType"
  | "experience"
  | "availability"
  | "manualDriving"
  | "paymentMethod"
  | "payrateType"
  | "hstGst"
  | "verificationStatus"
  | "consentStatus";

/** group -> stored English value -> the end of the key in the locale files (`jobseekerOptions.<group>.<key>`). */
const KEYS: Record<OptionGroup, Record<string, string>> = {
  licenseType: {
    None: "none",
    Forklifter: "forklifter",
    "Walk-in Operator": "walkInOperator",
    "Raymond Reach": "raymondReach",
    "Crown Reach": "crownReach",
    Auditor: "auditor",
    Clerk: "clerk",
  },
  experience: {
    "0-6 Months": "months06",
    "6-12 Months": "months612",
    "1-2 Years": "years12",
    "2-3 Years": "years23",
    "3-4 Years": "years34",
    "4-5 Years": "years45",
    "5+ Years": "years5Plus",
  },
  availability: { "Full-Time": "fullTime", "Part-Time": "partTime" },
  manualDriving: { NA: "na", Yes: "yes", No: "no" },
  paymentMethod: {
    Cash: "cash",
    "Corporation-Cheque": "corporationCheque",
    "Corporation-Direct Deposit": "corporationDirectDeposit",
    "e-Transfer": "eTransfer",
    "SIN-Direct Deposit": "sinDirectDeposit",
    "SIN and cash": "sinAndCash",
    "SIN and e-Transfer": "sinAndETransfer",
    Cheque: "cheque",
  },
  payrateType: {
    Hourly: "hourly",
    Daily: "daily",
    Monthly: "monthly",
    Salary: "salary",
    Commission: "commission",
  },
  hstGst: { None: "none" },
  verificationStatus: {
    pending: "pending",
    verified: "verified",
    rejected: "rejected",
  },
  consentStatus: {
    pending: "pending",
    completed: "completed",
    expired: "expired",
  },
};

/** A stored value of a profile in the page's language (empty for none; the value itself when it has no text of its own). */
export function jobseekerOptionLabel(
  group: OptionGroup,
  value: string | null | undefined,
  t: (key: string) => string
): string {
  if (!value) return "";
  const key = KEYS[group][value];
  return key ? t(`jobseekerOptions.${group}.${key}`) : value;
}
