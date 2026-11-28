// What the client form gets from the server and what it sends back (inbox 95, 96). Kept out of ClientCreate.tsx,
// which may not grow (scripts/file-size-baseline.txt); the cases are in server/tests/unit/clientFormData.test.ts.
import type { ClientData } from "../../services/api/client";

/**
 * The server answers a client and a draft with every column name camel-cased, so the four invoice copy flags come as
 * `invoiceCc2`, `invoiceCc3`, `invoiceCcDispatch` and `invoiceCcAccounts`; the form's fields (and the names the save
 * sends) are `invoiceCC2` ... `invoiceCCAccounts`.
 */
const COPY_FLAGS: Array<[answerKey: string, formKey: string]> = [
  ["invoiceCc2", "invoiceCC2"],
  ["invoiceCc3", "invoiceCC3"],
  ["invoiceCcDispatch", "invoiceCCDispatch"],
  ["invoiceCcAccounts", "invoiceCCAccounts"],
];

/**
 * The form's text fields (text boxes and dropdowns). The create form leaves the ones nobody filled in out of the
 * save, so the table stores null there (the dropdowns nobody chose, the second and third contact and address, the
 * website, the notes); the form's check wants text. The two lists with a fixed choice (currency, invoice language) and
 * the WSIB code (which allows null) are not here.
 */
const TEXT_FIELDS = [
  "companyName",
  "billingName",
  "shortCode",
  "listName",
  "website",
  "clientManager",
  "salesPerson",
  "accountingPerson",
  "accountingManager",
  "clientRep",
  "workProvince",
  "contactPersonName1",
  "emailAddress1",
  "mobile1",
  "contactPersonName2",
  "emailAddress2",
  "mobile2",
  "contactPersonName3",
  "emailAddress3",
  "mobile3",
  "dispatchDeptEmail",
  "accountsDeptEmail",
  "streetAddress1",
  "city1",
  "province1",
  "postalCode1",
  "streetAddress2",
  "city2",
  "province2",
  "postalCode2",
  "streetAddress3",
  "city3",
  "province3",
  "postalCode3",
  "preferredPaymentMethod",
  "terms",
  "payCycle",
  "creditLimit",
  "notes",
];

/** Decodes the HTML entities the server stores in the website (needs a browser). */
export function decodeHtmlEntities(text: string): string {
  const textArea = document.createElement("textarea");
  textArea.innerHTML = text;
  return textArea.value;
}

/**
 * A client or draft as the server answered, ready for the form's `reset`: the website decoded, each copy flag under
 * the form's own name (the answer's name is dropped, so a draft save does not send the same column twice), and a text
 * field stored as null shown empty (inbox 96). `storedNullFields` says which ones those were.
 */
export function prepareClientDataForForm(
  data: ClientData,
  decode: (text: string) => string = decodeHtmlEntities
): ClientData {
  const result: Record<string, unknown> = { ...data };

  if (typeof result.website === "string" && result.website) {
    result.website = decode(result.website);
  }

  for (const [answerKey, formKey] of COPY_FLAGS) {
    if (answerKey in result) {
      result[formKey] = result[answerKey] === true;
      delete result[answerKey];
    }
  }

  for (const field of TEXT_FIELDS) {
    if (result[field] === null) result[field] = "";
  }

  return result as ClientData;
}

/** The text fields the answer holds as null (the form shows them empty). */
export function storedNullFields(data: ClientData): string[] {
  const answer = data as Record<string, unknown>;
  return TEXT_FIELDS.filter((field) => answer[field] === null);
}

/**
 * What the form sends: the fields that were stored as null and are still empty go back as null, so saving does not
 * turn a null into "". A field the person emptied (it held text) is sent as empty text, as the create form sends one.
 */
export function restoreStoredNulls<T extends object>(
  values: T,
  nullFields: string[]
): T {
  const result = { ...values } as Record<string, unknown>;
  for (const field of nullFields) {
    if (result[field] === "") result[field] = null;
  }
  return result as T;
}

/**
 * What a screen keeps between loading a client or draft and saving it: `remember` the answer it loaded, `restore` the
 * values it is about to send.
 */
export function createNullTracker() {
  let fields: string[] = [];
  return {
    remember: (data: ClientData) => {
      fields = storedNullFields(data);
    },
    restore: <T extends object>(values: T): T =>
      restoreStoredNulls(values, fields),
  };
}
