import { defineConfig, type Project } from "@playwright/test";
import { isolatedLaunchOptions } from "./support/isolated-browser";

// Every project, in the order they run on one machine: each data-writing chain waits for the one before, so no two
// write the same tables at once.
const ALL_PROJECTS: Project[] = [
  // signs in the accounts the Reports journeys use, once, and saves their browser state in .auth/
  { name: "setup", testMatch: /auth\.setup\.ts/ },
  {
    name: "journeys",
    testIgnore: [
      /auth\.setup\.ts/,
      /timesheets-.*\.spec\.ts/,
      /invoices-.*\.spec\.ts/,
      /clients-.*\.spec\.ts/,
      /consent-.*\.spec\.ts/,
      /positions-.*\.spec\.ts/,
      /jobseekers-.*\.spec\.ts/,
      /jobseeker-pay-table\.spec\.ts/,
      /auth-sign-up\.spec\.ts/,
      /users-admin\.spec\.ts/,
    ],
    dependencies: ["setup"],
  },
  // The Timesheets journeys write timesheets (removed after each test, with the dates they move) and read the list of
  // all of them, so no two of them may run at the same time, and none may run while the journeys above read the
  // clients' and jobseekers' last-activity dates (the Reports tables): each file is a project that waits for the one
  // before, the first for every other journey.
  {
    name: "timesheets-entry",
    testMatch: /timesheets-entry\.spec\.ts/,
    dependencies: ["setup", "journeys"],
  },
  {
    name: "timesheets-bulk",
    testMatch: /timesheets-bulk\.spec\.ts/,
    dependencies: ["timesheets-entry"],
  },
  {
    name: "timesheets-list-view",
    testMatch: /timesheets-list-view\.spec\.ts/,
    dependencies: ["timesheets-bulk"],
  },
  // The Invoices journeys write invoices (and files in the invoices bucket, removed after each test) and the list reads
  // all of them: like the Timesheets files, each is a project that waits for the one before, the first for the
  // Timesheets journeys (an invoice write moves the clients' and jobseekers' last-activity dates too).
  {
    name: "invoices-create",
    testMatch: /invoices-create\.spec\.ts/,
    dependencies: ["timesheets-list-view"],
  },
  {
    name: "invoices-list-view",
    testMatch: /invoices-list-view\.spec\.ts/,
    dependencies: ["invoices-create"],
  },
  // The Clients journeys write clients and drafts (removed after each test, with the dates they move) and the list reads
  // all of them: each file is a project that waits for the one before, the first for the Invoices journeys (the Reports
  // journeys read the clients too, and they run before everything here).
  {
    name: "clients-create",
    testMatch: /clients-create\.spec\.ts/,
    dependencies: ["invoices-list-view"],
  },
  {
    name: "clients-list-view",
    testMatch: /clients-list-view\.spec\.ts/,
    dependencies: ["clients-create"],
  },
  // The Consent journeys write documents, templates and records (removed after each test; a request, a resend and a
  // signature also write files and the sent and signed dates) and the jobseeker sign-in reads the employment agreement
  // template, which the onboarding journey makes for a moment: each file is a project that waits for the one before,
  // the first for the Clients journeys, so nothing else is running while one of them has rows in the consent tables.
  {
    name: "consent-public",
    testMatch: /consent-public\.spec\.ts/,
    dependencies: ["clients-list-view"],
  },
  {
    name: "consent-staff",
    testMatch: /consent-staff\.spec\.ts/,
    dependencies: ["consent-public"],
  },
  {
    name: "consent-create",
    testMatch: /consent-create\.spec\.ts/,
    dependencies: ["consent-staff"],
  },
  // The Jobseekers journeys write profiles, drafts, sign-in accounts and files in the documents bucket (removed after each
  // test, with the dates they move) and the list reads all of them: each file is a project that waits for the one before,
  // the first for the Consent journeys.
  {
    name: "jobseekers-create",
    testMatch: /jobseekers-create\.spec\.ts/,
    dependencies: ["consent-create"],
  },
  {
    name: "jobseekers-list-view",
    testMatch: /jobseekers-list-view\.spec\.ts/,
    dependencies: ["jobseekers-create"],
  },
  // The Positions journeys write positions, drafts and assignments (removed after each test, with the dates and the
  // synthetic embeddings they set) and the list reads all of them: each file is a project that waits for the one
  // before, the first for the Consent journeys.
  {
    name: "positions-create",
    testMatch: /positions-create\.spec\.ts/,
    dependencies: ["jobseekers-list-view"],
  },
  {
    name: "positions-list-view",
    testMatch: /positions-list-view\.spec\.ts/,
    dependencies: ["positions-create"],
  },
  {
    name: "positions-assign",
    testMatch: /positions-assign\.spec\.ts/,
    dependencies: ["positions-list-view"],
  },
  // The jobseeker pay table journey switches the flag jobseeker_payroll_summary through the Feature Flags screen (the
  // admin pages journey does too) and reads Sam Sinclair's timesheets: it runs last, alone.
  {
    name: "jobseeker-pay-table",
    testMatch: /jobseeker-pay-table\.spec\.ts/,
    dependencies: ["positions-assign"],
  },
  // The Auth and users journeys make and remove sign-in accounts (every address starts with "journey.") and the All Users
  // list reads all of them: each file is a project that waits for the one before, the first for the pay table journey,
  // so nothing else is running while one of them has an account of its own.
  {
    name: "auth-sign-up",
    testMatch: /auth-sign-up\.spec\.ts/,
    dependencies: ["jobseeker-pay-table"],
  },
  {
    name: "users-admin",
    testMatch: /users-admin\.spec\.ts/,
    dependencies: ["auth-sign-up"],
  },
];

// Which journeys run. Unset (or "all"): every project above, as on one machine. CI runs the parts below in parallel,
// each on its own runner with its own fresh database: there the chains cannot meet, so the first project of a part
// waits only for the sign-ins ("setup"). Every project but "setup" belongs to exactly one part (checked here), so a
// new chain cannot drop out of CI unnoticed.
const PARTS: Record<string, string[]> = {
  core: [
    "journeys",
    "timesheets-entry",
    "timesheets-bulk",
    "timesheets-list-view",
  ],
  "invoices-clients": [
    "invoices-create",
    "invoices-list-view",
    "clients-create",
    "clients-list-view",
  ],
  consent: [
    "consent-public",
    "consent-staff",
    "consent-create",
    "jobseekers-create",
    "jobseekers-list-view",
  ],
  positions: [
    "positions-create",
    "positions-list-view",
    "positions-assign",
    "jobseeker-pay-table",
    "auth-sign-up",
    "users-admin",
  ],
};

function projectsOfPart(part: string): Project[] {
  for (const project of ALL_PROJECTS) {
    const owners = Object.keys(PARTS).filter((key) =>
      PARTS[key].includes(project.name ?? "")
    );
    if (project.name !== "setup" && owners.length !== 1)
      throw new Error(
        `playwright.config.ts: project "${project.name}" must be in exactly one of PARTS`
      );
  }
  if (part === "all") return ALL_PROJECTS;
  const names = PARTS[part];
  if (!names)
    throw new Error(
      `E2E_PART="${part}": use all, ${Object.keys(PARTS).join(", ")}`
    );
  return ALL_PROJECTS.filter(
    (project) => project.name === "setup" || names.includes(project.name ?? "")
  ).map((project) => {
    if (project.name === "setup") return project;
    const inside = (project.dependencies ?? []).filter(
      (dep) => dep === "setup" || names.includes(dep)
    );
    return { ...project, dependencies: inside.length ? inside : ["setup"] };
  });
}

// Browser journeys (Chromium only) against the client and server that support/global-setup.ts starts on
// this machine. No fixed sleeps anywhere: every wait is for something the page shows or sends.
export default defineConfig({
  testDir: "tests",
  globalSetup: "./support/global-setup.ts",
  snapshotPathTemplate: "{testDir}/__snapshots__/{arg}{ext}",
  // staff sign-in sends one (recorded, never delivered) code per login; the journeys share one database
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["list"], ["github"]] : [["list"]],
  projects: projectsOfPart(process.env.E2E_PART || "all"),
  // a missing snapshot is a failure on CI, never a silent write
  updateSnapshots: process.env.CI ? "none" : "missing",
  use: {
    browserName: "chromium",
    // in its own network namespace where the machine asks for it (the CI runners: support/isolated-browser.ts)
    launchOptions: isolatedLaunchOptions(),
    locale: "en-CA",
    timezoneId: "America/Toronto",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  outputDir: "test-results",
});
