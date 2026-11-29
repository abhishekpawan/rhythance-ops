// The client form shows the check's English messages (`clientFormSchema.ts`, pinned by clientFormSchema.test.ts)
// through `translateFormMessage`. Every message the check can produce must have a key in both language files whose
// English text is that message, and a French text with the same {{placeholders}}.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { clientFormSchema } from "../../../client/src/pages/ClientManagement/create/clientFormSchema";
import {
  FORM_MESSAGE_KEYS,
  translateFormMessage,
} from "../../../client/src/pages/ClientManagement/create/translateFormMessage";

const clientDir = resolve(__dirname, "../../../client/src");
const readJson = (lang: string) =>
  JSON.parse(
    readFileSync(
      resolve(clientDir, `contexts/language/locales/${lang}/clientForm.json`),
      "utf8"
    )
  );
const en = readJson("en");
const fr = readJson("fr");

const lookup = (tree: unknown, key: string): string | undefined => {
  const value = key
    .split(".")
    .reduce<unknown>(
      (node, part) =>
        node && typeof node === "object"
          ? (node as Record<string, unknown>)[part]
          : undefined,
      tree
    );
  return typeof value === "string" ? value : undefined;
};
const placeholders = (text: string) =>
  [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

// every `message: "..."` written in the check's source
const source = readFileSync(
  resolve(clientDir, "pages/ClientManagement/create/clientFormSchema.ts"),
  "utf8"
);
const writtenMessages = [
  ...source.matchAll(/message:\s*"((?:[^"\\]|\\.)*)"/g),
].map((m) => m[1]);

// the messages the check really answers with, for empty and for wrong input
const answeredMessages = (data: Record<string, unknown>) => {
  const result = clientFormSchema.safeParse(data);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};
const producedMessages = [
  ...answeredMessages({}),
  ...answeredMessages({
    companyName: "",
    billingName: "",
    shortCode: "a",
    website: "abc",
    workProvince: "",
    wsibCode: "zz",
    contactPersonName1: "",
    emailAddress1: "x",
    mobile1: "",
    emailAddress2: "x",
    emailAddress3: "x",
    dispatchDeptEmail: "x",
    accountsDeptEmail: "x",
    streetAddress1: "",
    city1: "",
    province1: "",
    postalCode1: "",
    preferredPaymentMethod: "",
    terms: "",
    payCycle: "",
    creditLimit: "",
  }),
  ...answeredMessages({ shortCode: "abcdef" }),
];

describe("translateFormMessage", () => {
  it("reads the messages of the check", () => {
    expect(writtenMessages.length).toBeGreaterThanOrEqual(18);
    expect(new Set(producedMessages).size).toBeGreaterThanOrEqual(15);
  });

  it("has a key for every message the check is written with or answers with", () => {
    const all = new Set([...writtenMessages, ...producedMessages]);
    for (const message of all) {
      expect(FORM_MESSAGE_KEYS[message], message).toBeTypeOf("string");
    }
  });

  it("has English text equal to the message and French text with the same placeholders, in both files", () => {
    for (const [message, key] of Object.entries(FORM_MESSAGE_KEYS)) {
      const english = lookup(en, key);
      const french = lookup(fr, key);
      expect(english, `${key} (en)`).toBe(message);
      expect(french, `${key} (fr)`).toBeTruthy();
      expect(placeholders(french as string), key).toEqual(
        placeholders(english as string)
      );
    }
  });

  it("shows the message as it came when it is not in the table, and nothing for no message", () => {
    const t = (key: string) => `T:${key}`;
    expect(translateFormMessage(t, "Company name is required")).toBe(
      "T:clientForm.errors.companyNameRequired"
    );
    expect(translateFormMessage(t, "Something else")).toBe("Something else");
    expect(translateFormMessage(t, "toString")).toBe("toString");
    expect(translateFormMessage(t, undefined)).toBeUndefined();
  });
});
