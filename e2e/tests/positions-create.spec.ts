// Positions, the create, edit and draft screens as the admin, in English and in French (R-8, gate).
//   /position-management/create               a new position: every section of the form
//   /position-management/edit/:id             change one field of a position
//   /position-management/drafts/edit/:id      finish a draft
//
// The form is worked as a person works it (typing, ticking, choosing in the dropdowns), and each save is pinned by the
// request body the browser sends, written here by hand: every key and value the form holds when the person presses the
// button. The bill rate is money: the page works it out from the pay rate and the markup (and the markup from the bill
// rate), to the cent, and the body carries what the boxes show. After each save the row the database holds is read back.
// What is sent is the same in both languages: the pay rate type is the English value ("Hourly") whatever the language of the
// screen, which only shows it in its own words (inbox 135).
//
// The tests run one after the other (they write positions and drafts, and the list journeys read them): everything a
// test made is removed after it (`sweepPositions`); the title options the dropdown shows are added for the run.
import { type Page } from "@playwright/test";
import { expect, test as base } from "../support/fixtures";
import { STAFF } from "../../server/tests/seed/ids.mjs";
import { choose } from "../support/ui";
import {
  addOptions,
  answered,
  assignmentsOf,
  bodyOf,
  CLIENT,
  createDraftThroughServer,
  createPositionThroughServer,
  draftRow,
  POSITION,
  formErrors,
  fillPosition,
  formText,
  positionRow,
  removeOptions,
  savedDrafts,
  savedPositions,
  sweepPositions,
  watchPositionCalls,
  WORDS,
  type FormValues,
} from "../support/position-screens";

base.describe.configure({ mode: "serial" });

const CREATE = "/position-management/create";
const LIST = /\/position-management$/;
const NORTHWIND = "Northwind Test Staffing Client";

/** The keys the Create Position form sends for an ordinary position, written by hand (the server keeps only these: inbox 128). */
const CREATE_KEYS = [
  "assignedTo",
  "billRate",
  "city",
  "client",
  "clientManager",
  "description",
  "documentsRequired",
  "employmentTerm",
  "employmentType",
  "endDate",
  "experience",
  "isSubcategory",
  "isSubcategoryForm",
  "markup",
  "notes",
  "numberOfPositions",
  "overtimeBillRate",
  "overtimeEnabled",
  "overtimeHours",
  "overtimePayRate",
  "payrateType",
  "positionCategory",
  "positionCode",
  "positionNumber",
  "postalCode",
  "preferredPaymentMethod",
  "premiumPayRate",
  "projCompDate",
  "province",
  "regularPayRate",
  "salesManager",
  "showOnJobPortal",
  "startDate",
  "stat",
  "streetAddress",
  "taskTime",
  "terms",
  "title",
];

/** The form open and ready: the clients are loaded (the dropdown is not a skeleton) and the first box is there. */
async function openCreate(page: Page, language: string, path = CREATE) {
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  await expect(page.locator("#startDate")).toBeVisible();
  await expect(page.locator(".invoice-dropdown-skeleton")).toHaveCount(0);
}

/** The required fields, as a person types them; the rest comes from the client or from the form's own defaults. */
const MINIMAL: FormValues = {
  client: NORTHWIND,
  title: "R8 Journey Title",
  startDate: "2027-01-04",
  endDate: "2027-06-30",
  description: "R8 journey description",
  employmentTerm: "Temporary",
  employmentType: "Full-time",
  positionCategory: "Warehouse",
  experience: "0-6 Months",
  sin: true,
  numberOfPositions: "2",
  regularPayRate: "20",
  markup: "75",
  notes: "R8 journey notes",
};

/** What the form holds for them: the client's address and managers copied in, the code the server made, the defaults. */
const DOCUMENTS_OFF = {
  license: false,
  driverAbstract: false,
  tdgCertificate: false,
  sin: false,
  immigrationStatus: false,
  passport: false,
  cvor: false,
  resume: false,
  articlesOfIncorporation: false,
  directDeposit: false,
};
const bodyOfMinimal = () => ({
  client: CLIENT.northwind,
  title: "R8 Journey Title",
  positionCode: "NW004",
  startDate: "2027-01-04",
  endDate: "2027-06-30",
  showOnJobPortal: false,
  stat: false,
  isSubcategoryForm: false,
  isSubcategory: false,
  clientManager: "Test Recruiter Manager",
  salesManager: "Test Sales",
  positionNumber: "",
  description: "R8 journey description",
  streetAddress: "1 Test Street",
  city: "Toronto",
  province: "ON",
  postalCode: "M5V 0A1",
  employmentTerm: "Temporary",
  employmentType: "Full-time",
  positionCategory: "Warehouse",
  experience: "0-6 Months",
  documentsRequired: { ...DOCUMENTS_OFF, sin: true },
  payrateType: "Hourly",
  numberOfPositions: 2,
  regularPayRate: "20",
  premiumPayRate: "",
  markup: "75",
  billRate: "35.00",
  overtimeEnabled: false,
  overtimeHours: "",
  overtimeBillRate: "",
  overtimePayRate: "",
  preferredPaymentMethod: "N/A",
  terms: "N/A",
  notes: "R8 journey notes",
  assignedTo: "",
  projCompDate: "",
  taskTime: "",
});

/** The stored row's columns that the journeys compare (the server's own names). */
const stored = (row: Record<string, any>) => {
  const {
    id: _id,
    created_at: _c,
    updated_at: _u,
    created_by_user_id: _cb,
    updated_by_user_id: _ub,
    position_code: _pc,
    ...rest
  } = row;
  return rest;
};

const submit = (page: Page) =>
  page.locator('form.client-form button[type="submit"]').click();

for (const language of ["en", "fr"] as const) {
  base.describe(`create, edit and draft in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(async () => {
      await sweepPositions();
      await addOptions();
    });
    base.afterAll(async () => {
      await sweepPositions();
      await removeOptions();
    });
    base.afterEach(sweepPositions);

    base("the empty form, as text", async ({ page }) => {
      await openCreate(page, language);
      expect(await formText(page)).toMatchSnapshot([
        "positions",
        `create-empty.${language}.txt`,
      ]);
    });

    base(
      "create a position with only the required fields",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        await openCreate(page, language);
        await fillPosition(page, MINIMAL);
        await expect(page.locator("#billRate")).toHaveValue("35.00");
        await submit(page);
        const sent = await answered(calls.creates);
        expect(bodyOf(sent)).toEqual(bodyOfMinimal());
        await expect(page).toHaveURL(LIST, { timeout: 15_000 });
        const rows = await savedPositions();
        expect(rows.length).toBe(1);
        expect(stored(rows[0])).toMatchObject({
          client: CLIENT.northwind,
          title: "R8 Journey Title",
          start_date: "2027-01-04",
          end_date: "2027-06-30",
          client_name: NORTHWIND,
          number_of_positions: 2,
          regular_pay_rate: "20",
          markup: "75",
          bill_rate: "35.00",
          payrate_type: "Hourly",
          preferred_payment_method: "N/A",
          terms: "N/A",
          is_draft: false,
          is_subcategory: false,
          assigned_jobseekers: [],
        });
        expect(rows[0].position_code).toBe("NW004");
      }
    );

    base("create a position with every field filled in", async ({ page }) => {
      const calls = watchPositionCalls(page);
      await openCreate(page, language);
      await fillPosition(page, {
        ...MINIMAL,
        title: "R8 Other Title",
        positionNumber: "R8-N-1",
        showOnJobPortal: true,
        stat: true,
        driverAbstract: true,
        passport: true,
        resume: true,
        directDeposit: true,
        premiumPayRate: "2.25",
        overtimeEnabled: true,
        overtimeHours: "44",
        overtimeBillRate: "52.50",
        overtimePayRate: "30.75",
        assignedTo: "Test Recruiter",
        projCompDate: "2027-05-31",
        taskTime: "08:00 - 16:00",
        streetAddress: "88 Typed Street",
        city: "Ottawa",
        province: "ON",
        postalCode: "K1A 0B1",
      });
      await submit(page);
      const sent = await answered(calls.creates);
      expect(bodyOf(sent)).toEqual({
        ...bodyOfMinimal(),
        title: "R8 Other Title",
        positionNumber: "R8-N-1",
        showOnJobPortal: true,
        stat: true,
        documentsRequired: {
          ...DOCUMENTS_OFF,
          sin: true,
          driverAbstract: true,
          passport: true,
          resume: true,
          directDeposit: true,
        },
        premiumPayRate: "2.25",
        overtimeEnabled: true,
        overtimeHours: "44",
        overtimeBillRate: "52.50",
        overtimePayRate: "30.75",
        assignedTo: "Test Recruiter",
        projCompDate: "2027-05-31",
        taskTime: "08:00 - 16:00",
        streetAddress: "88 Typed Street",
        city: "Ottawa",
        postalCode: "K1A 0B1",
      });
      await expect(page).toHaveURL(LIST, { timeout: 15_000 });
      const [row] = await savedPositions();
      expect(stored(row)).toMatchObject({
        position_number: "R8-N-1",
        show_on_job_portal: true,
        stat: true,
        premium_pay_rate: "2.25",
        overtime_enabled: true,
        overtime_hours: "44",
        overtime_bill_rate: "52.50",
        overtime_pay_rate: "30.75",
        assigned_to: "Test Recruiter",
        proj_comp_date: "2027-05-31",
        task_time: "08:00 - 16:00",
        street_address: "88 Typed Street",
        city: "Ottawa",
        postal_code: "K1A 0B1",
      });
    });

    // The page works the bill rate out of the pay rate and the markup, and the markup out of the bill rate, with
    // toFixed(2): every number below is worked out by hand (the third and fourth are the cases where a cent is decided
    // by the half: 26.68665 rounds up, 16.875 is exactly half and rounds up).
    const RATES: Array<[string, string, string, string]> = [
      // pay, markup typed, bill shown
      ["20", "75", "35.00", "pay 20 and markup 75 make 35.00"],
      ["20.50", "70.73", "35.00", "20.50 x 1.7073 = 34.99965 shows 35.00"],
      ["19.99", "33.5", "26.69", "19.99 x 1.335 = 26.68665 shows 26.69"],
      ["15", "12.5", "16.88", "15 x 1.125 = 16.875 shows 16.88"],
      ["10.05", "10", "11.06", "10.05 x 1.1 = 11.055 shows 11.06"],
    ].map(([a, b, c, d]) => [a, b, c, d] as [string, string, string, string]);
    base(
      "money: the bill rate follows the pay rate and the markup, to the cent",
      async ({ page }) => {
        await openCreate(page, language);
        for (const [pay, markup, bill, why] of RATES) {
          await page.locator("#regularPayRate").fill(pay);
          await page.locator("#markup").fill(markup);
          await expect(page.locator("#billRate"), why).toHaveValue(bill);
        }
      }
    );

    // and the markup follows a typed bill rate: (36.99 - 20.50) / 20.50 = 80.439 shows 80.44; (26.68 - 19.99) / 19.99 =
    // 33.4667 shows 33.47; 35 over 20 is exactly 75.00
    const MARKUPS: Array<[string, string, string]> = [
      ["20.50", "36.99", "80.44"],
      ["19.99", "26.68", "33.47"],
      ["20", "35", "75.00"],
    ];
    base(
      "money: the markup follows the pay rate and a typed bill rate, to the cent",
      async ({ page }) => {
        await openCreate(page, language);
        for (const [pay, bill, markup] of MARKUPS) {
          await page.locator("#regularPayRate").fill(pay);
          await page.locator("#billRate").fill(bill);
          await expect(
            page.locator("#markup"),
            `${pay} and ${bill}`
          ).toHaveValue(markup);
        }
        // a pay rate changed afterwards moves the bill rate (the markup stays what it was): 30 x 1.75 = 52.50
        await page.locator("#markup").fill("75");
        await page.locator("#regularPayRate").fill("30");
        await expect(page.locator("#billRate")).toHaveValue("52.50");
      }
    );

    base(
      "a subcategory row: the bill rate follows its pay rate and markup, the markup follows its bill rate, to the cent",
      async ({ page }) => {
        await openCreate(
          page,
          language,
          "/position-management/create-subcategory"
        );
        await page
          .locator(".custom-dropdown-trigger", { hasText: /types \(/i })
          .first()
          .click();
        await page
          .locator(".custom-dropdown-option", { hasText: "R8 Training" })
          .first()
          .click();
        await page.mouse.click(2, 2);
        const row = (field: string) =>
          page.locator(`[name="subcategoryPositionDetails.0.${field}"]`);
        await expect(row("regularPayRate")).toBeVisible();
        await row("regularPayRate").fill("19.99");
        await row("markup").fill("33.5");
        await expect(row("billRate")).toHaveValue("26.69"); // 19.99 x 1.335 = 26.68665
        await row("billRate").fill("40");
        await expect(row("markup")).toHaveValue("100.10"); // 20.01 / 19.99
        await row("regularPayRate").fill("10");
        await expect(row("billRate")).toHaveValue("20.01"); // the markup (100.10) follows the new pay rate
      }
    );

    base(
      "the form's own refusals: the browser's, the form's, and the end date after the start",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        await openCreate(page, language);
        // empty: the browser's own "fill out this field" stops the submit, nothing is sent
        await submit(page);
        await expect(page).toHaveURL(/\/position-management\/create$/);
        expect(calls.creates.length).toBe(0);
        // everything the browser asks for, but no document ticked: the form says so under the documents
        await fillPosition(page, { ...MINIMAL, sin: false });
        await submit(page);
        await expect(page.locator(".form-error").first()).toBeVisible();
        expect(await formErrors(page)).toMatchSnapshot([
          "positions",
          `create-errors.${language}.txt`,
        ]);
        expect(calls.creates.length).toBe(0);
        // an end date that is not after the start date: said at the top of the form, nothing sent
        await fillPosition(page, {
          sin: true,
          startDate: "2027-06-30",
          endDate: "2027-06-30",
        });
        await submit(page);
        await expect(page.locator(".error-message")).toContainText(
          WORDS[language].endBeforeStart
        );
        expect(calls.creates.length).toBe(0);
        expect((await savedPositions()).length).toBe(0);
      }
    );

    base(
      "leaving a filled form asks to save a draft: the draft body, the row",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        await openCreate(page, language);
        await fillPosition(page, {
          client: NORTHWIND,
          title: "R8 Journey Title",
          startDate: "2027-01-04",
          description: "R8 draft description",
        });
        await page
          .getByRole("button", { name: WORDS[language].cancel })
          .click();
        await page.locator(".confirmation-modal button.danger").click();
        const sent = await answered(calls.draftCreates);
        const body = bodyOf(sent);
        expect(body).toMatchObject({
          client: CLIENT.northwind,
          title: "R8 Journey Title",
          positionCode: "NW004",
          startDate: "2027-01-04",
          description: "R8 draft description",
          isDraft: true,
          isSubcategoryForm: false,
          payrateType: "Hourly",
          preferredPaymentMethod: "N/A",
          terms: "N/A",
        });
        await expect(page).toHaveURL(LIST, { timeout: 15_000 });
        const [draft] = await savedDrafts();
        expect(draft).toMatchObject({
          client: CLIENT.northwind,
          client_name: NORTHWIND,
          title: "R8 Journey Title",
          position_code: "NW004",
          start_date: "2027-01-04",
          description: "R8 draft description",
          is_draft: true,
        });
        expect((await savedPositions()).length).toBe(0);
      }
    );

    base(
      "finish a draft as a position: the position is made, the draft is deleted",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        // the draft is saved the way a person saves it: part of the form filled, then leaving it and keeping the draft
        await openCreate(page, language);
        await fillPosition(page, {
          client: NORTHWIND,
          title: "R8 Journey Title",
          startDate: "2027-01-04",
          description: "R8 draft to finish",
        });
        await page
          .getByRole("button", { name: WORDS[language].cancel })
          .click();
        await page.locator(".confirmation-modal button.danger").click();
        await answered(calls.draftCreates);
        await expect(page).toHaveURL(LIST, { timeout: 15_000 });
        const [made] = await savedDrafts();
        await openCreate(
          page,
          language,
          `/position-management/drafts/edit/${made.id}`
        );
        await expect(page.locator("#description")).toHaveValue(
          "R8 draft to finish"
        );
        await fillPosition(page, {
          endDate: "2027-06-30",
          employmentTerm: "Temporary",
          employmentType: "Full-time",
          positionCategory: "Warehouse",
          experience: "0-6 Months",
          sin: true,
          numberOfPositions: "2",
          regularPayRate: "20",
          markup: "75",
          notes: "R8 journey notes",
        });
        await expect(page.locator("#billRate")).toHaveValue("35.00");
        // the draft holds no project completion date (null in the table) and the form takes that as nothing typed: the
        // button sends the position, the date goes back as it was (inbox 136)
        await submit(page);
        const created = await answered(calls.creates);
        const body = bodyOf(created);
        expect(body).toMatchObject({
          client: CLIENT.northwind,
          title: "R8 Journey Title",
          startDate: "2027-01-04",
          endDate: "2027-06-30",
          description: "R8 draft to finish",
          regularPayRate: "20",
          markup: "75",
          billRate: "35.00",
          numberOfPositions: 2,
          projCompDate: null,
          // the draft kept NW004; the code is made again when a draft is opened, and the draft's own counts: NW005
          positionCode: "NW005",
        });
        expect(body).not.toHaveProperty("isDraft");
        const deleted = await answered(calls.draftDeletes);
        expect(new URL(deleted.url()).pathname).toBe(
          `/api/positions/draft/${made.id}`
        );
        await expect(page).toHaveURL(
          /\/position-management\/drafts$|\/position-management$/,
          { timeout: 15_000 }
        );
        expect(await draftRow(made.id)).toBeNull();
        expect((await savedDrafts()).length).toBe(0);
        expect((await savedPositions()).length).toBe(1);
      }
    );

    base(
      "finish a draft whose empty fields are null: only what the form requires is typed, the null fields go back as null",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        // a draft as the table holds one that was made without the optional boxes: they are null, not empty texts
        const draft = await createDraftThroughServer({
          client: CLIENT.northwind,
          title: "R8 Null Draft",
          startDate: "2027-01-04",
          description: "R8 draft with null fields",
          streetAddress: "1 Test Street",
          city: "Toronto",
          province: "ON",
          postalCode: "M5V 0A1",
          employmentTerm: "Temporary",
          employmentType: "Full-time",
          positionCategory: "Warehouse",
          experience: "0-6 Months",
          payrateType: "Hourly",
          numberOfPositions: 2,
          regularPayRate: "20",
          billRate: "35.00",
        });
        expect(draft).toMatchObject({
          markup: null,
          client_manager: null,
          sales_manager: null,
          position_number: null,
          premium_pay_rate: null,
          assigned_to: null,
          proj_comp_date: null,
          task_time: null,
          notes: null,
          end_date: null,
        });
        await openCreate(
          page,
          language,
          `/position-management/drafts/edit/${draft.id}`
        );
        await expect(page.locator("#description")).toHaveValue(
          "R8 draft with null fields"
        );
        // the form requires an end date, notes and one document, and the draft has none of them
        await fillPosition(page, {
          endDate: "2027-06-30",
          notes: "R8 finished draft",
          sin: true,
        });
        await submit(page);
        const created = await answered(calls.creates);
        expect(bodyOf(created)).toMatchObject({
          title: "R8 Null Draft",
          endDate: "2027-06-30",
          notes: "R8 finished draft",
          markup: null,
          clientManager: null,
          salesManager: null,
          assignedTo: null,
          projCompDate: null,
          taskTime: null,
          premiumPayRate: null,
          // the two the table cannot leave empty take the form's own default
          preferredPaymentMethod: "N/A",
          terms: "N/A",
        });
        await expect(page).toHaveURL(
          /\/position-management\/drafts$|\/position-management$/,
          { timeout: 15_000 }
        );
        const [row] = await savedPositions();
        expect(row).toMatchObject({
          title: "R8 Null Draft",
          markup: null,
          client_manager: null,
          sales_manager: null,
          assigned_to: null,
          proj_comp_date: null,
          task_time: null,
          preferred_payment_method: "N/A",
          terms: "N/A",
        });
        expect(await draftRow(draft.id)).toBeNull();
      }
    );

    base(
      "edit a position: the form holds what is stored, one change is a PUT with the whole form",
      async ({ page }) => {
        // made the way the form makes a position: the client's managers copied in, the optional boxes sent empty
        // (the empty date becomes null in the table, the empty texts stay empty)
        const made = await createPositionThroughServer("R8 Journey Title", {
          positionCode: "R8EDIT1",
          positionNumber: "R8-N-9",
          clientManager: "Test Recruiter Manager",
          salesManager: "Test Sales",
          regularPayRate: "20",
          premiumPayRate: "",
          markup: "75",
          billRate: "35.00",
          experience: "0-6 Months",
          assignedTo: "",
          projCompDate: "",
          taskTime: "",
        });
        const calls = watchPositionCalls(page);
        await openCreate(
          page,
          language,
          `/position-management/edit/${made.id}`
        );
        await expect(page.locator("#description")).toHaveValue(
          "R8 journey position. Synthetic."
        );
        expect(await formText(page)).toMatchSnapshot([
          "positions",
          `edit-form.${language}.txt`,
        ]);
        await page.locator("#city").fill("Ottawa");
        // a position the form made has no project completion date (null in the table): the form takes that as nothing
        // typed, the button sends the change and the date goes back as it was (inbox 136)
        await submit(page);
        const sent = await answered(calls.updates);
        expect(new URL(sent.url()).pathname).toBe(`/api/positions/${made.id}`);
        const body = bodyOf(sent);
        expect(body).toMatchObject({
          client: CLIENT.northwind,
          title: "R8 Journey Title",
          positionCode: "R8EDIT1",
          positionNumber: "R8-N-9",
          city: "Ottawa",
          regularPayRate: "20",
          markup: "75",
          billRate: "35.00",
          numberOfPositions: 2,
          projCompDate: null,
        });
        await expect(page).toHaveURL(LIST, { timeout: 15_000 });
        const row = await positionRow(made.id);
        expect(row).toMatchObject({
          city: "Ottawa",
          proj_comp_date: null,
          updated_by_user_id: row.created_by_user_id,
        });
      }
    );

    // "Copy from a position" resets the form with every column of the source (the page keeps what it needs and the rest
    // rides along in the form's values). R-8b step 2a (inbox 128): the server keeps only the keys the form sends.
    /**
     * The copy card with a client and one of its positions chosen, and the form filled from it (the code made again). The
     * source is the seeded Warehouse Associate: its client manager, sales manager, position number, premium pay rate,
     * overtime figures, assigned-to, project completion date and task time are all null in the table (inbox 136).
     */
    async function copyOfASource(page: Page) {
      const stored = await positionRow(POSITION.warehouse);
      expect(stored).toMatchObject({
        client_manager: null,
        sales_manager: null,
        position_number: null,
        premium_pay_rate: null,
        assigned_to: null,
        proj_comp_date: null,
        task_time: null,
      });
      await openCreate(page, language);
      // the position dropdown is a skeleton while the client's positions load, and the dropdown that is second on the page
      // then is the form's own client one: choose the position only once the answer is in and the skeleton is gone
      const loaded = page.waitForResponse(
        (r) =>
          new URL(r.url()).pathname ===
          `/api/positions/client/${CLIENT.northwind}`
      );
      await choose(page, 0, "Northwind");
      await loaded;
      await expect(page.locator(".invoice-dropdown-skeleton")).toHaveCount(0);
      await choose(page, 1, "Warehouse Associate - ");
      await expect(page.locator("#description")).toHaveValue(
        "Pick and pack. Synthetic position."
      );
      await expect(page.locator("#positionCode")).toHaveValue("NW004");
      return stored;
    }

    base(
      "copy from a position, then create: the body holds the form's keys, the row has its own id, stamps and maker and nobody assigned",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        const source = await copyOfASource(page);
        // the seeded source asks for what the form requires and the seed leaves out: one document and the notes
        await fillPosition(page, { sin: true, notes: "R8 copied notes" });
        await submit(page);
        const sent = await answered(calls.creates);
        // the copy's own columns (id, stamps, who is assigned, the embedding) stay in the form's values and never reach the
        // body: the form's check keeps only the fields it knows
        expect(Object.keys(bodyOf(sent)).sort()).toEqual(CREATE_KEYS);
        // the fields that were null in the source go as null, not as an empty text; the overtime figures go empty as for any
        // position without overtime
        expect(bodyOf(sent)).toMatchObject({
          clientManager: null,
          salesManager: null,
          positionNumber: null,
          premiumPayRate: null,
          assignedTo: null,
          projCompDate: null,
          taskTime: null,
          overtimeHours: "",
          overtimeBillRate: "",
          overtimePayRate: "",
        });
        await expect(page).toHaveURL(LIST, { timeout: 15_000 });
        const rows = (await savedPositions()).filter((r) => r.id !== source.id);
        expect(rows.length).toBe(1);
        const [row] = rows;
        expect(row.id).not.toBe(source.id);
        expect(new Date(row.created_at).getTime()).toBeGreaterThan(
          new Date(source.created_at).getTime()
        );
        expect(row).toMatchObject({
          created_by_user_id: STAFF.admin.id,
          updated_by_user_id: STAFF.admin.id,
          assigned_jobseekers: [],
          position_code: "NW004",
          is_draft: false,
          // what the copy carried
          client: CLIENT.northwind,
          title: "Warehouse Associate",
          description: "Pick and pack. Synthetic position.",
          city: "Toronto",
          regular_pay_rate: "20",
          markup: "75",
          bill_rate: "35",
          // what was null in the source goes back as null: the body carries null, not an empty text
          client_manager: null,
          sales_manager: null,
          position_number: null,
          premium_pay_rate: null,
          assigned_to: null,
          proj_comp_date: null,
          task_time: null,
        });
        // the source keeps its three assigned jobseekers
        expect(await assignmentsOf(source.id)).toHaveLength(3);
      }
    );

    base(
      "copy from a position, then save a draft: the body carries the copy's own columns, the draft is made without them",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        const source = await copyOfASource(page);
        await page
          .getByRole("button", { name: WORDS[language].saveDraft })
          .click();
        const sent = await answered(calls.draftCreates);
        // a draft is saved from the form's values as they are held, so the copy's own columns ride along; the server
        // keeps only the draft's fields (R-8b step 2a, inbox 128). Before, the save was a 500 and no draft was made.
        const keys = Object.keys(bodyOf(sent));
        for (const key of [
          "assignedJobseekers",
          "createdAt",
          "createdByUserId",
          "isPrimarySubcategory",
          "isSubcategory",
          "jobEmbedding",
          "subcategoryGroupId",
          "updatedAt",
        ])
          expect(keys, key).toContain(key);
        const [draft] = await savedDrafts();
        expect((await savedDrafts()).length).toBe(1);
        expect(draft).toMatchObject({
          is_draft: true,
          created_by_user_id: STAFF.admin.id,
          client: CLIENT.northwind,
          title: "Warehouse Associate",
          position_code: "NW004",
          description: "Pick and pack. Synthetic position.",
          city: "Toronto",
          client_manager: null,
          position_number: null,
          proj_comp_date: null,
        });
        expect(draft.id).not.toBe(source.id);
        // the stamp is the server's own (the test server's clock stands still), not the source's
        expect(draft.created_at).not.toBe(source.created_at);
        expect(draft.subcategory_group_id).toBeNull();
      }
    );
  });
}
