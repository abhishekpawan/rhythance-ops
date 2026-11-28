// DEV-8 (inbox 95 and 96): what the client form is given from the server's answer, and what it sends back.
// `client/src/pages/ClientManagement/clientFormData.ts` holds the functions; ClientCreate.tsx uses them.
import { describe, expect, it } from "vitest";

import {
  createNullTracker,
  prepareClientDataForForm,
  restoreStoredNulls,
  storedNullFields,
} from "../../../client/src/pages/ClientManagement/clientFormData";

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

describe("a text field stored as null (inbox 96)", () => {
  const stored = {
    companyName: "Null Co",
    listName: null,
    website: null,
    contactPersonName2: "",
    notes: "keep",
    wsibCode: null,
    mergeInvoice: false,
  };

  it("shows empty in the form; the other fields are left as they are", () => {
    const form = prepareClientDataForForm(stored as never, noDecode);
    expect(form).toEqual({
      companyName: "Null Co",
      listName: "",
      website: "",
      contactPersonName2: "",
      notes: "keep",
      wsibCode: null,
      mergeInvoice: false,
    });
  });

  it("storedNullFields lists the text fields that were null (not the empty ones, not wsibCode)", () => {
    expect(storedNullFields(stored as never)).toEqual(["listName", "website"]);
  });

  it("restoreStoredNulls sends an untouched null as null and a stored empty text as empty text", () => {
    const sent = restoreStoredNulls(
      { listName: "", website: "", contactPersonName2: "", notes: "keep" },
      storedNullFields(stored as never)
    );
    expect(sent).toEqual({
      listName: null,
      website: null,
      contactPersonName2: "",
      notes: "keep",
    });
  });

  it("a field that held text and was emptied is sent empty, not null", () => {
    const sent = restoreStoredNulls(
      { listName: "", notes: "" },
      storedNullFields(stored as never)
    );
    expect(sent).toEqual({ listName: null, notes: "" });
  });

  it("a null field the person filled in is sent as typed", () => {
    expect(
      restoreStoredNulls({ website: "https://x.test" }, ["website"])
    ).toEqual({ website: "https://x.test" });
  });

  it("the tracker remembers one answer and restores the values of the save", () => {
    const tracker = createNullTracker();
    expect(tracker.restore({ listName: "" })).toEqual({ listName: "" });
    tracker.remember(stored as never);
    expect(tracker.restore({ listName: "", notes: "" })).toEqual({
      listName: null,
      notes: "",
    });
  });
});
