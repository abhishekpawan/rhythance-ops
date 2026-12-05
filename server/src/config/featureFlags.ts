/**
 * Feature flag registry: the single list of every per-portal behaviour switch.
 *
 * - The code is the source of truth for WHICH flags exist and their defaults.
 * - The `feature_flags` table (one per portal database) only stores overrides.
 * - `intended` documents what each portal is supposed to have, so the
 *   super-admin page doubles as a tracker of how the portals differ.
 * - `wired` is true only when application code actually reads the flag. A flag
 *   that is not wired is tracked and visible but read-only, so nobody believes
 *   flipping it changes behaviour when it does not.
 *
 * To add a flag: add an entry here, read it with `isFeatureEnabled(key)` on the
 * server or `useFeatureFlag(key)` on the client, and set `wired: true`.
 * Remove the entry once every portal has the feature permanently.
 */

export type PortalId = "godspeed" | "gdworkforce" | "canhire" | "allstaff";

export const PORTALS: ReadonlyArray<{ id: PortalId; label: string }> = [
  { id: "godspeed", label: "Godspeed" },
  { id: "gdworkforce", label: "GD Workforce" },
  { id: "canhire", label: "CanHire" },
  { id: "allstaff", label: "All Staff" },
];

export type FeatureFlagCategory =
  | "dashboard"
  | "positions"
  | "jobseeker_profile"
  | "admin";

/** A text value that belongs to a flag (stored in the flag's `config`). */
export interface FeatureFlagSettingDefinition {
  /** Name inside `config`. Never rename once in use. */
  key: string;
  label: string;
  description?: string;
  /** Used when this portal's database has no value for the setting. */
  defaultValue: string;
}

export interface FeatureFlagDefinition {
  /** Stable identifier stored in the database. Never rename once in use. */
  key: string;
  title: string;
  description: string;
  category: FeatureFlagCategory;
  /** Value used when this portal's database has no override row. */
  defaultEnabled: boolean;
  /** True once application code reads this flag. */
  wired: boolean;
  /** Intended state per portal (documentation / tracking). */
  intended: Partial<Record<PortalId, boolean>>;
  /**
   * True when the browser reads this flag (`useFeatureFlag`, `FeatureGate`): only these are sent by
   * `GET /api/feature-flags`. Leave it out for a flag only the server reads; unmarked is the default.
   */
  clientVisible?: boolean;
  /** Extra context for the super-admin page. */
  notes?: string;
  /** Text values this flag needs besides on/off (editable on the super-admin page). */
  settings?: ReadonlyArray<FeatureFlagSettingDefinition>;
}

export const FEATURE_FLAGS: ReadonlyArray<FeatureFlagDefinition> = [
  {
    key: "jobseeker_payroll_summary",
    clientVisible: true,
    title: "Jobseeker payroll summary cards",
    description:
      'Shows "Total No. Hours" and "Gross Amount" cards on the Jobseeker dashboard.',
    category: "dashboard",
    defaultEnabled: false,
    wired: true,
    intended: {
      canhire: true,
      gdworkforce: true,
      godspeed: false,
      allstaff: false,
    },
    notes:
      "Requested for CanHire and GD Workforce only. Turn it on from this page for those portals. Hours = regular + overtime; Gross Amount = pay before deductions.",
  },
  {
    key: "jobseeker_pay_table",
    clientVisible: true,
    title: "Jobseeker pay table",
    description:
      'Shows the "Pay by job" table (week ending, job, hours paid, gross pay) under the cards on the Jobseeker dashboard.',
    category: "dashboard",
    defaultEnabled: false,
    wired: true,
    intended: {
      canhire: true,
      gdworkforce: false,
      godspeed: false,
      allstaff: false,
    },
    notes:
      "Separate from the payroll cards flag so it can go portal by portal. On for CanHire only for now; turn it on from this page for another portal when its client asks. Shows the jobseeker's own pay only, never bill rates or invoice amounts.",
  },
  {
    key: "subcategory_positions",
    clientVisible: true,
    title: "Subcategory positions",
    description:
      "Subcategory position pages, menu entry and the subcategory option in dropdown management.",
    category: "positions",
    defaultEnabled: true,
    wired: true,
    intended: {
      godspeed: true,
      gdworkforce: true,
      canhire: true,
      allstaff: true,
    },
    notes:
      "Previously hard-coded (commented out) in the Godspeed and GD Workforce branches. Now on for every portal.",
  },
  {
    key: "attach_handbook_to_assignment_email",
    title: "Employee handbook on assignment email",
    description:
      "Attaches the employee handbook PDF (read from this portal's storage) to the email a jobseeker receives when they are assigned to a position.",
    category: "positions",
    defaultEnabled: false,
    wired: true,
    intended: {
      godspeed: true,
      gdworkforce: false,
      canhire: false,
      allstaff: false,
    },
    notes:
      "Previously hard-coded for Godspeed. Where the handbook is read from and what the attachment is called are settings below; the defaults are Godspeed's.",
    settings: [
      {
        key: "bucket",
        label: "Storage bucket",
        description: "Supabase storage bucket that holds the handbook.",
        defaultValue: "default-documents",
      },
      {
        key: "path",
        label: "File path in the bucket",
        description: "Path of the handbook PDF inside the bucket.",
        defaultValue: "employeeHandbook/employeeHandbook2024.pdf",
      },
      {
        key: "fileName",
        label: "Attachment name in the email",
        description: "File name the jobseeker sees on the attachment.",
        defaultValue: "Godspeed_Employee_Handbook_2024.pdf",
      },
    ],
  },
  {
    key: "hide_jobseeker_pay_rate",
    clientVisible: true,
    title: "Hide pay rate in jobseeker compensation",
    description:
      "Hides the pay rate and bill rate inputs on the jobseeker profile Compensation step (values default to 0).",
    category: "jobseeker_profile",
    defaultEnabled: false,
    wired: true,
    intended: {
      gdworkforce: true,
      godspeed: false,
      canhire: false,
      allstaff: false,
    },
    notes: "Previously hard-coded in the GD Workforce branch only. Now controlled here; on for GD Workforce.",
  },
  {
    key: "jobseeker_profile_godspeed_rules",
    clientVisible: true,
    title: "Godspeed jobseeker profile rules",
    description:
      "Lighter jobseeker profile rules: the driver's licence number is required; SIN, most address/qualification fields and the compensation fields are optional; the mandatory document is a driver's licence or passport (instead of SIN + government ID). Applies to the profile forms and to the server checks.",
    category: "jobseeker_profile",
    defaultEnabled: false,
    wired: true,
    intended: {
      godspeed: true,
      gdworkforce: false,
      canhire: false,
      allstaff: false,
    },
    notes:
      "Previously a code fork in the Godspeed branch. Turn on only for portals that want the lighter rules; Godspeed has it on.",
  },
  {
    key: "ai_chat",
    clientVisible: true,
    title: "AI chat in the menu",
    description:
      "Shows the AI Chat entry in the side menu for staff. Turn it on for a portal only after its database has migration 037 and its AI service has the chat switched on (CHAT_ENABLED); until then the chat page shows a notice.",
    category: "admin",
    defaultEnabled: false,
    wired: true,
    intended: {
      godspeed: true,
      gdworkforce: true,
      canhire: true,
      allstaff: true,
    },
    notes:
      "Hides the menu entry only; the /ai-chat page itself still opens and shows the service's notice until the chat is switched on. Rollout is one portal at a time, stage first (docs/features/ai-chat.md).",
  },
  {
    key: "staff_two_factor_enforced",
    title: "Enforce two-step login for staff on the server",
    description:
      "Admin and recruiter accounts must enter the phone code before the server accepts their session. Without it the code is only checked by the login screen, so anyone with the password can skip it. Jobseekers are never affected.",
    category: "admin",
    defaultEnabled: true,
    wired: true,
    intended: {
      godspeed: true,
      gdworkforce: true,
      canhire: true,
      allstaff: true,
    },
    notes:
      "On by default, so a new portal is protected from day one; the four live portals have it on (2026-11-19). Staff who are signed in when it is turned on are sent back to the login screen once and enter a phone code. The demo portals (stage database) store enabled=false: the demo login bypasses the code. Apply migration 035 to a new portal's database first.",
  },
];

const FLAG_BY_KEY = new Map(FEATURE_FLAGS.map((f) => [f.key, f]));

export function getFeatureFlagDefinition(
  key: string
): FeatureFlagDefinition | undefined {
  return FLAG_BY_KEY.get(key);
}

export function isKnownFeatureFlag(key: string): boolean {
  return FLAG_BY_KEY.has(key);
}
