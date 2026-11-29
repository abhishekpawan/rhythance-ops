// R-6s: the client form's check (`client/src/pages/ClientManagement/create/clientFormSchema.ts`, moved out of
// ClientCreate.tsx verbatim) and the server's key conversion (`server/src/services/client.case.ts`, moved out of
// routes/clients.ts verbatim). The expected values are today's answers, odd ones included.
import { describe, expect, it } from "vitest";
import { clientFormSchema } from "../../../client/src/pages/ClientManagement/create/clientFormSchema";
import {
  camelToSnakeCase,
  convertObjectToCamelCase,
} from "../../src/services/client.case";

const valid = {
  companyName: "Northwind Test",
  billingName: "Northwind Billing",
  shortCode: "NW",
  listName: "",
  website: "",
  currency: "CAD",
  workProvince: "ON",
  wsibCode: "",
  contactPersonName1: "Pat Example",
  emailAddress1: "pat@example.test",
  mobile1: "+1 555 0100",
  invoiceLanguage: "English",
  streetAddress1: "1 Test Street",
  city1: "Toronto",
  province1: "ON",
  postalCode1: "M5V 1A1",
  preferredPaymentMethod: "Cheque",
  terms: "Net 30",
  payCycle: "Weekly",
  creditLimit: "1000",
};

const messagesFor = (data: Record<string, unknown>) => {
  const result = clientFormSchema.safeParse(data);
  return result.success
    ? []
    : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("clientFormSchema", () => {
  it("accepts the required fields alone and fills the defaults", () => {
    const result = clientFormSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.mergeInvoice).toBe(false);
    expect(result.data.invoiceCC2).toBe(false);
    expect(result.data.invoiceCC3).toBe(false);
    expect(result.data.invoiceCCDispatch).toBe(false);
    expect(result.data.invoiceCCAccounts).toBe(false);
    expect(result.data.wsibCode).toBeNull(); // an empty WSIB code is sent as null
    expect(result.data.website).toBe("");
  });

  it("names every required field that is missing", () => {
    expect(messagesFor({})).toEqual([
      "companyName: Required",
      "billingName: Required",
      "shortCode: Required",
      "currency: Required",
      "workProvince: Required",
      "contactPersonName1: Required",
      "emailAddress1: Required",
      "mobile1: Required",
      "invoiceLanguage: Required",
      "streetAddress1: Required",
      "city1: Required",
      "province1: Required",
      "postalCode1: Required",
      "preferredPaymentMethod: Required",
      "terms: Required",
      "payCycle: Required",
      "creditLimit: Required",
    ]);
  });

  it("gives the form's own words for empty required text", () => {
    const empty = Object.fromEntries(
      Object.entries(valid).map(([k, v]) => [
        k,
        ["currency", "invoiceLanguage"].includes(k) ? v : "",
      ])
    );
    expect(messagesFor(empty)).toEqual([
      "companyName: Company name is required",
      "billingName: Billing name is required",
      "shortCode: Short code must be at least 2 characters",
      "workProvince: Work province is required",
      "contactPersonName1: Contact person name is required",
      "emailAddress1: Valid email is required",
      "mobile1: Mobile number is required",
      "streetAddress1: Street address is required",
      "city1: City is required",
      "province1: Province is required",
      "postalCode1: Postal code is required",
      "preferredPaymentMethod: Payment method is required",
      "terms: Terms are required",
      "payCycle: Pay cycle is required",
      "creditLimit: Credit limit is required",
    ]);
  });

  it("short code: 2 to 5 characters", () => {
    expect(messagesFor({ ...valid, shortCode: "N" })).toEqual([
      "shortCode: Short code must be at least 2 characters",
    ]);
    expect(messagesFor({ ...valid, shortCode: "NWIND" })).toEqual([]);
    expect(messagesFor({ ...valid, shortCode: "NWINDS" })).toEqual([
      "shortCode: Short code must be 5 characters or less",
    ]);
  });

  it("website: empty or a full URL", () => {
    expect(messagesFor({ ...valid, website: "https://example.test" })).toEqual(
      []
    );
    expect(messagesFor({ ...valid, website: "example.test" })).toEqual([
      "website: Must be a valid URL",
    ]);
  });

  it("WSIB code: one capital letter and one digit, empty or null", () => {
    expect(
      clientFormSchema.safeParse({ ...valid, wsibCode: "A1" }).data?.wsibCode
    ).toBe("A1");
    expect(
      clientFormSchema.safeParse({ ...valid, wsibCode: null }).data?.wsibCode
    ).toBeNull();
    expect(
      clientFormSchema.safeParse({ ...valid, wsibCode: undefined }).data
        ?.wsibCode
    ).toBeUndefined();
    const refused =
      "wsibCode: WSIB code must be 1 letter followed by 1 number (e.g., A1)";
    expect(messagesFor({ ...valid, wsibCode: "a1" })).toEqual([refused]);
    expect(messagesFor({ ...valid, wsibCode: "AB" })).toEqual([refused]);
    expect(messagesFor({ ...valid, wsibCode: "A12" })).toEqual([refused]);
  });

  it("optional emails: empty or a valid address", () => {
    for (const key of [
      "emailAddress2",
      "emailAddress3",
      "dispatchDeptEmail",
      "accountsDeptEmail",
    ]) {
      expect(messagesFor({ ...valid, [key]: "" })).toEqual([]);
      expect(messagesFor({ ...valid, [key]: "ops@example.test" })).toEqual([]);
      expect(messagesFor({ ...valid, [key]: "not-an-email" })).toEqual([
        `${key}: Valid email is required`,
      ]);
    }
  });

  it("currency and invoice language take only their listed values", () => {
    expect(
      messagesFor({ ...valid, currency: "USD", invoiceLanguage: "French" })
    ).toEqual([]);
    expect(messagesFor({ ...valid, currency: "EUR" })).toEqual([
      "currency: Invalid enum value. Expected 'CAD' | 'USD', received 'EUR'",
    ]);
    expect(messagesFor({ ...valid, invoiceLanguage: "Spanish" })).toEqual([
      "invoiceLanguage: Invalid enum value. Expected 'English' | 'French', received 'Spanish'",
    ]);
  });

  it("keeps the copy flags it is given", () => {
    const result = clientFormSchema.safeParse({
      ...valid,
      invoiceCC2: true,
      invoiceCCDispatch: true,
    });
    expect(result.data?.invoiceCC2).toBe(true);
    expect(result.data?.invoiceCCDispatch).toBe(true);
    expect(result.data?.invoiceCC3).toBe(false);
  });

  it("refuses a null in a text field (the form turns stored nulls into empty text first, DEV-8)", () => {
    expect(messagesFor({ ...valid, listName: null })).toEqual([
      "listName: Expected string, received null",
    ]);
  });
});

describe("camelToSnakeCase", () => {
  it.each([
    ["companyName", "company_name"],
    ["contactPersonName1", "contact_person_name1"],
    ["emailAddress3", "email_address3"],
    ["postalCode2", "postal_code2"],
    ["preferredPaymentMethod", "preferred_payment_method"],
    ["invoiceCC2", "invoice_cc2"],
    ["invoiceCC3", "invoice_cc3"],
    ["invoiceCCDispatch", "invoice_cc_dispatch"],
    ["invoiceCCAccounts", "invoice_cc_accounts"],
    ["wsibCode", "wsib_code"],
    ["invoiceCcDispatch", "invoice_cc_dispatch"], // the name the server answers with
    ["invoiceCCX", "invoice_ccx"], // two capitals in a row: no second underscore
    ["URLPath", "u_rlpath"], // a capital at index 1 still gets an underscore
    ["CompanyName", "company_name"],
    ["already_snake", "already_snake"],
    ["", ""],
  ])("%s -> %s", (input, expected) => {
    expect(camelToSnakeCase(input)).toBe(expected);
  });
});

describe("convertObjectToCamelCase", () => {
  it("renames every key, nested objects and arrays included", () => {
    expect(
      convertObjectToCamelCase({
        company_name: "Northwind",
        invoice_cc2: true,
        invoice_cc_dispatch: false,
        contact_person_name1: "Pat",
        address_1: "kept", // only an underscore before a lowercase letter is removed
        meta: { last_activity_at: "2026-01-01", tags: [{ tag_name: "a" }] },
        credit_limit: 1000,
        notes: null,
      })
    ).toEqual({
      companyName: "Northwind",
      invoiceCc2: true, // not the form's invoiceCC2 (inbox 95, 98)
      invoiceCcDispatch: false,
      contactPersonName1: "Pat",
      address_1: "kept",
      meta: { lastActivityAt: "2026-01-01", tags: [{ tagName: "a" }] },
      creditLimit: 1000,
      notes: null,
    });
  });

  it("returns null, undefined and plain values as they are", () => {
    expect(convertObjectToCamelCase(null)).toBeNull();
    expect(convertObjectToCamelCase(undefined)).toBeUndefined();
    expect(convertObjectToCamelCase("text_value")).toBe("text_value");
    expect(convertObjectToCamelCase([{ short_code: "NW" }, 3])).toEqual([
      { shortCode: "NW" },
      3,
    ]);
  });
});
