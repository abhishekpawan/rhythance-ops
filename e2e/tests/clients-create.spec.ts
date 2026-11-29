// Clients, the create, edit and draft screens as the admin, in English and in French (R-6, gate).
//   /client-management/create          a new client: every section of the form
//   /client-management/edit/:id        change one field of a client
//   /client-management/drafts/edit/:id finish a draft
//
// The form is worked as a person works it (typing, ticking, choosing in the dropdowns), and each save is pinned by the
// request body the browser sends, written here by hand: every key and value the form holds when the person presses the
// button. The invoice screens read these fields (the tax region, the contacts and their copy flags, the currency, the
// payment terms), so the body is the proof the split of the form changes none of them. After each save the row the
// database holds is read back. The words on the screens come in both languages (inbox 44); what is sent to the server is
// the same in both (the invoice language dropdown shows "Français" in French and sends "French").
//
// The tests run one after the other (they write clients and drafts, and the list journeys read them): everything a test
// made is removed after it (`sweepClients`).
import { expect, test as base } from "../support/fixtures";
import {
  answered,
  bodyOf,
  createClientThroughServer,
  CLIENT,
  createDraftThroughServer,
  fillForm,
  formText,
  savedClients,
  savedDrafts,
  sweepClients,
  watchClientCalls,
  WORDS,
  type FormValues,
} from "../support/client-screens";

base.describe.configure({ mode: "serial" });

const CREATE = "/client-management/create";

// What the form holds when a person has typed nothing: every registered text box is empty, the check boxes and the two
// dropdowns with a first choice (currency, invoice language) have their defaults, and the dropdowns nobody touched are
// not in the body at all.
const BLANK = {
  companyName: "",
  billingName: "",
  shortCode: "",
  website: "",
  mergeInvoice: false,
  currency: "CAD",
  wsibCode: null,
  contactPersonName1: "",
  emailAddress1: "",
  mobile1: "",
  contactPersonName2: "",
  emailAddress2: "",
  invoiceCC2: false,
  mobile2: "",
  contactPersonName3: "",
  emailAddress3: "",
  invoiceCC3: false,
  mobile3: "",
  dispatchDeptEmail: "",
  invoiceCCDispatch: false,
  accountsDeptEmail: "",
  invoiceCCAccounts: false,
  invoiceLanguage: "English",
  streetAddress1: "",
  city1: "",
  postalCode1: "",
  streetAddress2: "",
  city2: "",
  postalCode2: "",
  streetAddress3: "",
  city3: "",
  postalCode3: "",
  creditLimit: "",
  notes: "",
};

/** The dropdowns nobody chose: the create form leaves them out, so the table holds null (inbox 96). */
const NULL_DROPDOWNS = {
  listName: null,
  clientManager: null,
  clientRep: null,
  salesPerson: null,
  accountingPerson: null,
  accountingManager: null,
  province2: null,
  province3: null,
};

/** The required fields only, as a person types them. */
const MINIMAL: FormValues = {
  companyName: "R6 Journey Minimal",
  billingName: "R6 Journey Minimal Billing",
  shortCode: "rm",
  workProvince: "(ON)",
  contactPersonName1: "Mina Minimal",
  emailAddress1: "mina.minimal@example.test",
  mobile1: "+15555550201",
  streetAddress1: "1 Minimal Street",
  city1: "Toronto",
  province1: "(ON)",
  postalCode1: "M5V 0A1",
  preferredPaymentMethod: /^Cheque$/,
  terms: "Net 30",
  payCycle: "1 Week Hold - Weekly Pay",
  creditLimit: "10000",
};
const MINIMAL_BODY = {
  ...BLANK,
  companyName: "R6 Journey Minimal",
  billingName: "R6 Journey Minimal Billing",
  shortCode: "rm",
  workProvince: "ON",
  contactPersonName1: "Mina Minimal",
  emailAddress1: "mina.minimal@example.test",
  mobile1: "+15555550201",
  streetAddress1: "1 Minimal Street",
  city1: "Toronto",
  province1: "ON",
  postalCode1: "M5V 0A1",
  preferredPaymentMethod: "Cheque",
  terms: "Net 30",
  payCycle: "1 Week Hold - Weekly Pay",
  creditLimit: "10000",
};

/** Every section of the form filled in: three contacts with their copy flags, three addresses, the payment terms. */
const FULL: FormValues = {
  companyName: "R6 Journey Full",
  billingName: "R6 Journey Full Billing",
  shortCode: "rf",
  website: "https://example.test/journey",
  clientManager: "Ajay",
  clientRep: "Amandeep Kaur",
  salesPerson: "Abrar Syed",
  accountingPerson: "Ankit",
  accountingManager: "Hiral Patel",
  mergeInvoice: true,
  currency: "USD",
  workProvince: "(QC)",
  wsibCode: "B2",
  contactPersonName1: "Fran First",
  emailAddress1: "fran.first@example.test",
  mobile1: "+15555550211",
  contactPersonName2: "Sam Second",
  emailAddress2: "sam.second@example.test",
  mobile2: "+15555550212",
  invoiceCC2: true,
  contactPersonName3: "Tia Third",
  emailAddress3: "tia.third@example.test",
  mobile3: "+15555550213",
  dispatchDeptEmail: "dispatch@example.test",
  invoiceCCDispatch: true,
  accountsDeptEmail: "accounts@example.test",
  invoiceLanguage: "French",
  streetAddress1: "11 First Street",
  city1: "Montreal",
  province1: "(QC)",
  postalCode1: "H2Y 1A1",
  streetAddress2: "22 Second Avenue",
  city2: "Toronto",
  province2: "(ON)",
  postalCode2: "M5V 0A2",
  streetAddress3: "33 Third Road",
  city3: "Vancouver",
  province3: "(BC)",
  postalCode3: "V6B 1A3",
  preferredPaymentMethod: /^e-Transfer$/,
  terms: "Net 45",
  payCycle: "2 Week Hold - Biweekly Pay",
  creditLimit: "25000",
  notes: "R6 journey notes",
};
const FULL_BODY = {
  companyName: "R6 Journey Full",
  billingName: "R6 Journey Full Billing",
  shortCode: "rf",
  website: "https://example.test/journey",
  clientManager: "Ajay",
  clientRep: "Amandeep Kaur",
  salesPerson: "Abrar Syed",
  accountingPerson: "Ankit",
  accountingManager: "Hiral Patel",
  mergeInvoice: true,
  currency: "USD",
  workProvince: "QC",
  wsibCode: "B2",
  contactPersonName1: "Fran First",
  emailAddress1: "fran.first@example.test",
  mobile1: "+15555550211",
  contactPersonName2: "Sam Second",
  emailAddress2: "sam.second@example.test",
  invoiceCC2: true,
  mobile2: "+15555550212",
  contactPersonName3: "Tia Third",
  emailAddress3: "tia.third@example.test",
  invoiceCC3: false,
  mobile3: "+15555550213",
  dispatchDeptEmail: "dispatch@example.test",
  invoiceCCDispatch: true,
  accountsDeptEmail: "accounts@example.test",
  invoiceCCAccounts: false,
  invoiceLanguage: "French",
  streetAddress1: "11 First Street",
  city1: "Montreal",
  province1: "QC",
  postalCode1: "H2Y 1A1",
  streetAddress2: "22 Second Avenue",
  city2: "Toronto",
  province2: "ON",
  postalCode2: "M5V 0A2",
  streetAddress3: "33 Third Road",
  city3: "Vancouver",
  province3: "BC",
  postalCode3: "V6B 1A3",
  preferredPaymentMethod: "e-Transfer",
  terms: "Net 45",
  payCycle: "2 Week Hold - Biweekly Pay",
  creditLimit: "25000",
  notes: "R6 journey notes",
};

/** The stored row's columns for the same values (the server's own names; a column the form left empty is "" or null). */
const stored = (row: Record<string, any>) => {
  const {
    id: _id,
    created_at: _c,
    updated_at: _u,
    created_by_user_id: _cb,
    updated_by_user_id: _ub,
    last_activity_at: _la,
    ...rest
  } = row;
  return rest;
};

const submit = (page: import("@playwright/test").Page) =>
  page.locator('form.client-form button[type="submit"]').click();

for (const language of ["en", "fr"] as const) {
  base.describe(`create, edit and draft in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    base.beforeAll(sweepClients);
    base.afterEach(sweepClients);

    base("the empty form, as text", async ({ page }) => {
      await page.goto(CREATE);
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      await expect(page.locator("#companyName")).toBeVisible();
      expect(await formText(page)).toMatchSnapshot([
        "clients",
        `create-empty.${language}.txt`,
      ]);
    });

    base("create a client with only the required fields", async ({ page }) => {
      const calls = watchClientCalls(page);
      await page.goto(CREATE);
      await fillForm(page, MINIMAL);
      await submit(page);
      const sent = await answered(calls.creates);
      expect(bodyOf(sent)).toEqual(MINIMAL_BODY);
      await expect(page).toHaveURL(/\/client-management$/, { timeout: 15_000 });
      const rows = await savedClients();
      expect(rows.length).toBe(1);
      expect(stored(rows[0])).toMatchObject({
        company_name: "R6 Journey Minimal",
        short_code: "RM",
        work_province: "ON",
        currency: "CAD",
        invoice_language: "English",
        invoice_cc2: false,
        terms: "Net 30",
        website: "",
        wsib_code: null,
      });
    });

    base("create a client with every section filled in", async ({ page }) => {
      const calls = watchClientCalls(page);
      await page.goto(CREATE);
      await fillForm(page, FULL);
      await submit(page);
      const sent = await answered(calls.creates);
      expect(bodyOf(sent)).toEqual(FULL_BODY);
      await expect(page).toHaveURL(/\/client-management$/, { timeout: 15_000 });
      const rows = await savedClients();
      expect(rows.length).toBe(1);
      expect(stored(rows[0])).toEqual({
        company_name: "R6 Journey Full",
        billing_name: "R6 Journey Full Billing",
        short_code: "RF",
        list_name: null,
        website: "https://example.test/journey",
        client_manager: "Ajay",
        sales_person: "Abrar Syed",
        accounting_person: "Ankit",
        accounting_manager: "Hiral Patel",
        client_rep: "Amandeep Kaur",
        merge_invoice: true,
        currency: "USD",
        work_province: "QC",
        wsib_code: "B2",
        contact_person_name1: "Fran First",
        email_address1: "fran.first@example.test",
        mobile1: "+15555550211",
        contact_person_name2: "Sam Second",
        email_address2: "sam.second@example.test",
        invoice_cc2: true,
        mobile2: "+15555550212",
        contact_person_name3: "Tia Third",
        email_address3: "tia.third@example.test",
        invoice_cc3: false,
        mobile3: "+15555550213",
        dispatch_dept_email: "dispatch@example.test",
        invoice_cc_dispatch: true,
        accounts_dept_email: "accounts@example.test",
        invoice_cc_accounts: false,
        invoice_language: "French",
        street_address1: "11 First Street",
        city1: "Montreal",
        province1: "QC",
        postal_code1: "H2Y 1A1",
        street_address2: "22 Second Avenue",
        city2: "Toronto",
        province2: "ON",
        postal_code2: "M5V 0A2",
        street_address3: "33 Third Road",
        city3: "Vancouver",
        province3: "BC",
        postal_code3: "V6B 1A3",
        preferred_payment_method: "e-Transfer",
        terms: "Net 45",
        pay_cycle: "2 Week Hold - Biweekly Pay",
        credit_limit: "25000",
        notes: "R6 journey notes",
        is_draft: false,
      });
    });

    base(
      "the form refuses what it cannot send and sends nothing",
      async ({ page }) => {
        const calls = watchClientCalls(page);
        await page.goto(CREATE);
        await submit(page);
        const errors = page.locator(".form-error");
        await expect(errors.first()).toBeVisible();
        const empty = await errors.allInnerTexts();
        await fillForm(page, {
          ...MINIMAL,
          shortCode: "r",
          website: "not a url",
          wsibCode: "z",
          emailAddress1: "not an email",
          emailAddress2: "also not",
        });
        await submit(page);
        await expect(
          page.locator(".form-error", { hasText: WORDS[language].shortCodeMin })
        ).toBeVisible();
        const bad = await errors.allInnerTexts();
        expect(JSON.stringify({ empty, bad }, null, 2) + "\n").toMatchSnapshot([
          "clients",
          `create-errors.${language}.json`,
        ]);
        expect(calls.creates.length).toBe(0);
        expect((await savedClients()).length).toBe(0);
      }
    );

    base(
      "save a draft, change it, and finish it as a client",
      async ({ page }) => {
        const calls = watchClientCalls(page);
        await page.goto(CREATE);
        await fillForm(page, {
          companyName: "R6 Journey Draft",
          shortCode: "rd",
          contactPersonName1: "Dana Draft",
          invoiceCC2: true,
        });
        await page
          .getByRole("button", { name: WORDS[language].saveDraft })
          .click();
        const first = await answered(calls.draftCreates);
        expect(bodyOf(first)).toEqual({
          ...BLANK,
          companyName: "R6 Journey Draft",
          shortCode: "rd",
          contactPersonName1: "Dana Draft",
          invoiceCC2: true,
          isDraft: true,
        });
        let drafts = await savedDrafts();
        expect(drafts.length).toBe(1);
        expect(drafts[0]).toMatchObject({
          company_name: "R6 Journey Draft",
          short_code: "RD",
          invoice_cc2: true,
          is_draft: true,
        });
        // a second save of the same draft is a change of that draft, not a new one
        await fillForm(page, { city1: "Ottawa" });
        await page
          .getByRole("button", { name: WORDS[language].saveDraft })
          .click();
        const second = await answered(calls.draftUpdates);
        expect(new URL(second.url()).pathname).toBe(
          `/api/clients/draft/${drafts[0].id}`
        );
        expect(bodyOf(second)).toEqual({
          ...BLANK,
          id: drafts[0].id,
          companyName: "R6 Journey Draft",
          shortCode: "rd",
          contactPersonName1: "Dana Draft",
          invoiceCC2: true,
          city1: "Ottawa",
          isDraft: true,
        });
        drafts = await savedDrafts();
        expect(drafts.length).toBe(1);
        expect(drafts[0].city1).toBe("Ottawa");

        // finish it from the drafts list: the draft opens with what was saved. Its dropdowns nobody chose are null in the
        // table: they show empty (inbox 96) and the client is made with them null, as the create form leaves them out
        await page.goto("/client-management/drafts");
        await expect(page.locator(".common-table tbody tr")).toHaveCount(1);
        await page
          .getByRole("button", { name: WORDS[language].editDraft })
          .click();
        await expect(page).toHaveURL(
          new RegExp(`/drafts/edit/${drafts[0].id}`)
        );
        await expect(page.locator("#city1")).toHaveValue("Ottawa");
        await fillForm(page, {
          billingName: "R6 Journey Draft Billing",
          workProvince: "(ON)",
          emailAddress1: "dana.draft@example.test",
          mobile1: "+15555550221",
          streetAddress1: "5 Draft Street",
          province1: "(ON)",
          postalCode1: "K1A 0B1",
          preferredPaymentMethod: /^Cheque$/,
          terms: "Due on Receipt",
          payCycle: "1 Week Hold - Biweekly Pay",
          creditLimit: "5000",
        });
        await submit(page);
        const created = await answered(calls.creates);
        expect(bodyOf(created)).toEqual({
          ...BLANK,
          ...NULL_DROPDOWNS,
          companyName: "R6 Journey Draft",
          billingName: "R6 Journey Draft Billing",
          // the draft keeps the short code in capitals
          shortCode: "RD",
          workProvince: "ON",
          contactPersonName1: "Dana Draft",
          emailAddress1: "dana.draft@example.test",
          mobile1: "+15555550221",
          invoiceCC2: true,
          streetAddress1: "5 Draft Street",
          city1: "Ottawa",
          province1: "ON",
          postalCode1: "K1A 0B1",
          preferredPaymentMethod: "Cheque",
          terms: "Due on Receipt",
          payCycle: "1 Week Hold - Biweekly Pay",
          creditLimit: "5000",
        });
        await answered(calls.draftDeletes);
        await expect(page).toHaveURL(/\/client-management$/, {
          timeout: 15_000,
        });
        expect((await savedDrafts()).length).toBe(0);
        const rows = await savedClients();
        expect(rows.length).toBe(1);
        expect(rows[0]).toMatchObject({
          company_name: "R6 Journey Draft",
          list_name: null,
          client_manager: null,
          province2: null,
          province3: null,
          website: "",
          invoice_cc2: true,
        });
      }
    );

    base(
      "finish a draft that has every dropdown filled in",
      async ({ page }) => {
        const draft = await createDraftThroughServer({
          ...BLANK,
          companyName: "R6 Journey Finish",
          billingName: "R6 Journey Finish Billing",
          // the table keeps the short code in capitals
          shortCode: "RG",
          listName: "",
          clientManager: "Ajay",
          clientRep: "Ajay",
          salesPerson: "Abrar Syed",
          accountingPerson: "Ankit",
          accountingManager: "Hiral Patel",
          workProvince: "ON",
          contactPersonName1: "Gil Finish",
          emailAddress1: "gil.finish@example.test",
          mobile1: "+15555550231",
          // the draft holds the copy flag of contact 2 (true): the form shows it ticked and the client is made with it on
          // (inbox 95; the answer names it `invoiceCc2` and the form `invoiceCC2`)
          invoiceCC2: true,
          streetAddress1: "6 Finish Street",
          city1: "Ottawa",
          province1: "ON",
          province2: "",
          province3: "",
          postalCode1: "K1A 0B2",
          preferredPaymentMethod: "Cheque",
          terms: "Net 60",
          payCycle: "1 Week Hold - Weekly Pay",
          creditLimit: "7000",
        });
        const calls = watchClientCalls(page);
        await page.goto(`/client-management/drafts/edit/${draft.id}`);
        await expect(page.locator("#city1")).toHaveValue("Ottawa");
        await submit(page);
        const created = await answered(calls.creates);
        expect(bodyOf(created)).toEqual({
          ...BLANK,
          companyName: "R6 Journey Finish",
          billingName: "R6 Journey Finish Billing",
          // the table keeps the short code in capitals
          shortCode: "RG",
          listName: "",
          clientManager: "Ajay",
          clientRep: "Ajay",
          salesPerson: "Abrar Syed",
          accountingPerson: "Ankit",
          accountingManager: "Hiral Patel",
          workProvince: "ON",
          contactPersonName1: "Gil Finish",
          emailAddress1: "gil.finish@example.test",
          mobile1: "+15555550231",
          // the draft holds the copy flag of contact 2 (true): the form shows it ticked and the client is made with it on
          // (inbox 95; the answer names it `invoiceCc2` and the form `invoiceCC2`)
          invoiceCC2: true,
          streetAddress1: "6 Finish Street",
          city1: "Ottawa",
          province1: "ON",
          province2: "",
          province3: "",
          postalCode1: "K1A 0B2",
          preferredPaymentMethod: "Cheque",
          terms: "Net 60",
          payCycle: "1 Week Hold - Weekly Pay",
          creditLimit: "7000",
        });
        await answered(calls.draftDeletes);
        expect(new URL(calls.draftDeletes[0].url()).pathname).toBe(
          `/api/clients/draft/${draft.id}`
        );
        await expect(page).toHaveURL(/\/client-management$/, {
          timeout: 15_000,
        });
        expect((await savedDrafts()).length).toBe(0);
        const rows = await savedClients();
        expect(rows.length).toBe(1);
        expect(rows[0]).toMatchObject({
          company_name: "R6 Journey Finish",
          invoice_cc2: true,
          terms: "Net 60",
        });
      }
    );

    base("change one field of a client", async ({ page }) => {
      // every field has a value (the list name too: the dropdown has no options in the test database, and a field that is
      // null in the table cannot be saved again by the form, see "a client with a null field" below)
      const made = await createClientThroughServer({
        ...FULL_BODY,
        listName: "",
        companyName: "R6 Journey Edit",
      });
      const calls = watchClientCalls(page);
      await page.goto(`/client-management/edit/${made.id}`);
      await expect(page.locator("#companyName")).toHaveValue("R6 Journey Edit");
      expect(await formText(page)).toMatchSnapshot([
        "clients",
        `edit-form.${language}.txt`,
      ]);
      await fillForm(page, { city1: "Laval" });
      await submit(page);
      const sent = await answered(calls.updates);
      expect(new URL(sent.url()).pathname).toBe(`/api/clients/${made.id}`);
      // The client holds the copy flags of contact 2 and of the dispatch address (true): the form shows them ticked and
      // the save keeps them (inbox 95; the answer names them `invoiceCc2` and `invoiceCcDispatch`, the form
      // `invoiceCC2` and `invoiceCCDispatch`). The short code comes back in capitals.
      await expect(page.locator("#invoiceCC2")).toBeChecked();
      await expect(page.locator("#invoiceCCDispatch")).toBeChecked();
      await expect(page.locator("#invoiceCC3")).not.toBeChecked();
      expect(bodyOf(sent)).toEqual({
        ...FULL_BODY,
        listName: "",
        companyName: "R6 Journey Edit",
        shortCode: "RF",
        city1: "Laval",
      });
      await expect(page).toHaveURL(/\/client-management$/, { timeout: 15_000 });
      const rows = await savedClients();
      expect(rows.length).toBe(1);
      expect(rows[0]).toMatchObject({
        city1: "Laval",
        invoice_cc2: true,
        invoice_cc_dispatch: true,
        invoice_language: "French",
      });
    });

    base(
      "a client with null fields opens with those fields empty",
      async ({ page }) => {
        // the seeded Northwind client has no website, second or third contact, client rep or accounting manager: null in the
        // table, and the form shows them empty (inbox 96)
        await page.goto(`/client-management/edit/${CLIENT.northwind}`);
        await expect(page.locator("#companyName")).toHaveValue(
          "Northwind Test Staffing Client"
        );
        expect(await formText(page)).toMatchSnapshot([
          "clients",
          `edit-seeded-form.${language}.txt`,
        ]);
        await expect(page.locator("#website")).toHaveValue("");
      }
    );

    base(
      "a client with null fields is saved again: what was null stays null, a field that is emptied is sent empty",
      async ({ page }) => {
        // made the way the create form makes a client: the dropdowns nobody chose are null in the table, the text boxes ""
        const made = await createClientThroughServer({
          ...MINIMAL_BODY,
          companyName: "R6 Journey Null",
          shortCode: "rn",
          website: "https://example.test/old",
        });
        expect(made.listName).toBeNull();
        const calls = watchClientCalls(page);
        await page.goto(`/client-management/edit/${made.id}`);
        await expect(page.locator("#website")).toHaveValue(
          "https://example.test/old"
        );
        await fillForm(page, { website: "", city1: "Laval" });
        await submit(page);
        const sent = await answered(calls.updates);
        expect(bodyOf(sent)).toEqual({
          ...MINIMAL_BODY,
          ...NULL_DROPDOWNS,
          companyName: "R6 Journey Null",
          shortCode: "RN",
          website: "",
          city1: "Laval",
        });
        await expect(page).toHaveURL(/\/client-management$/, {
          timeout: 15_000,
        });
        const rows = await savedClients();
        expect(rows.length).toBe(1);
        expect(rows[0]).toMatchObject({
          city1: "Laval",
          website: "",
          list_name: null,
          client_manager: null,
          client_rep: null,
          province2: null,
          province3: null,
          contact_person_name2: "",
        });
      }
    );

    base(
      "a draft that is opened and left alone is not saved again",
      async ({ page }) => {
        const draft = await createDraftThroughServer({
          companyName: "R6 Journey Left",
          shortCode: "rl",
        });
        const calls = watchClientCalls(page);
        await page.goto(`/client-management/drafts/edit/${draft.id}`);
        await expect(page.locator("#companyName")).toHaveValue(
          "R6 Journey Left"
        );
        expect(await formText(page)).toMatchSnapshot([
          "clients",
          `draft-form.${language}.txt`,
        ]);
        expect(calls.draftUpdates.length + calls.draftCreates.length).toBe(0);
      }
    );
  });
}
