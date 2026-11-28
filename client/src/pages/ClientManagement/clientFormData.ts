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

/** Decodes the HTML entities the server stores in the website (needs a browser). */
export function decodeHtmlEntities(text: string): string {
  const textArea = document.createElement("textarea");
  textArea.innerHTML = text;
  return textArea.value;
}

/**
 * A client or draft as the server answered, ready for the form's `reset`: the website decoded, and each copy flag
 * under the form's own name (the answer's name is dropped, so a draft save does not send the same column twice).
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

  return result as ClientData;
}
