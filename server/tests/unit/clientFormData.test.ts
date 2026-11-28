// DEV-8 (inbox 95 and 96): what the client form is given from the server's answer, and what it sends back.
// `client/src/pages/ClientManagement/clientFormData.ts` holds the functions; ClientCreate.tsx uses them.
import { describe, expect, it } from "vitest";

import { prepareClientDataForForm } from "../../../client/src/pages/ClientManagement/clientFormData";

const noDecode = (text: string) => text;

describe("prepareClientDataForForm: the invoice copy flags (inbox 95)", () => {
  it("gives each flag under the form's name, as stored, and drops the answer's name", () => {
    const form = prepareClientDataForForm(
      {
        companyName: "Copy Co",
        invoiceCc2: true,
        invoiceCc3: false,
        invoiceCcDispatch: true,
        invoiceCcAccounts: false,
      } as never,
      noDecode
    ) as Record<string, unknown>;
    expect(form).toEqual({
      companyName: "Copy Co",
      invoiceCC2: true,
      invoiceCC3: false,
      invoiceCCDispatch: true,
      invoiceCCAccounts: false,
    });
  });

  it("a flag stored as null is off", () => {
    const form = prepareClientDataForForm(
      { invoiceCc2: null, invoiceCcAccounts: true } as never,
      noDecode
    ) as Record<string, unknown>;
    expect(form).toEqual({ invoiceCC2: false, invoiceCCAccounts: true });
  });

  it("an answer without the flags gets none made up", () => {
    const form = prepareClientDataForForm(
      { companyName: "No Flags" },
      noDecode
    );
    expect(form).toEqual({ companyName: "No Flags" });
  });

  it("does not change what it was given", () => {
    const given = { invoiceCc2: true };
    prepareClientDataForForm(given as never, noDecode);
    expect(given).toEqual({ invoiceCc2: true });
  });
});

describe("prepareClientDataForForm: the website", () => {
  it("is decoded when there is one, and left alone when there is not", () => {
    const decode = (t: string) => t.replace("&amp;", "&");
    expect(
      prepareClientDataForForm(
        { website: "https://x.test/?a=1&amp;b=2" },
        decode
      ).website
    ).toBe("https://x.test/?a=1&b=2");
    expect(prepareClientDataForForm({ website: "" }, decode).website).toBe("");
    expect(
      "website" in prepareClientDataForForm({ companyName: "x" }, decode)
    ).toBe(false);
  });
});
