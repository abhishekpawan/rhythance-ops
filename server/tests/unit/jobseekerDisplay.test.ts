// R-9b step 2: the values a jobseeker profile stores in English, shown in the page's language. The stored value stays English
// (a dropdown's `value`); only the text on the screen is translated, and a value with no text of its own is shown as it is.
// The texts are read from the locale files themselves, so a key missing in either language fails here.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { jobseekerOptionLabel } from "../../../client/src/utils/jobseekerDisplay";
import {
  EXPERIENCE_LEVELS,
  LICENSE_TYPES,
  PAYMENT_METHODS,
  PAYRATE_TYPES,
} from "../../../client/src/constants/formOptions";

const load = (lang: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../../../client/src/contexts/language/locales/${lang}.json`,
        import.meta.url
      ),
      "utf8"
    )
  );
const locales: Record<string, any> = { en: load("en"), fr: load("fr") };
const translator = (lang: string) => (key: string) =>
  key.split(".").reduce((o: any, k) => o?.[k], locales[lang]) ??
  `MISSING ${key}`;

describe("jobseekerOptionLabel", () => {
  const en = translator("en");
  const fr = translator("fr");

  it("English writes every stored value as it is stored", () => {
    for (const v of LICENSE_TYPES)
      expect(jobseekerOptionLabel("licenseType", v, en)).toBe(v);
    for (const v of EXPERIENCE_LEVELS)
      expect(jobseekerOptionLabel("experience", v, en)).toBe(v);
    for (const v of PAYMENT_METHODS)
      expect(jobseekerOptionLabel("paymentMethod", v, en)).toBe(v);
    for (const v of PAYRATE_TYPES)
      expect(jobseekerOptionLabel("payrateType", v, en)).toBe(v);
    for (const v of ["Full-Time", "Part-Time"])
      expect(jobseekerOptionLabel("availability", v, en)).toBe(v);
    expect(jobseekerOptionLabel("manualDriving", "NA", en)).toBe("NA");
  });

  it("French has a text of its own for every option of the form (no key is missing)", () => {
    const groups: Array<
      [Parameters<typeof jobseekerOptionLabel>[0], readonly string[]]
    > = [
      ["licenseType", LICENSE_TYPES],
      ["experience", EXPERIENCE_LEVELS],
      ["paymentMethod", PAYMENT_METHODS],
      ["payrateType", PAYRATE_TYPES],
      ["availability", ["Full-Time", "Part-Time"]],
      ["manualDriving", ["NA", "Yes", "No"]],
      ["verificationStatus", ["pending", "verified", "rejected"]],
      ["consentStatus", ["pending", "completed", "expired"]],
    ];
    for (const [group, values] of groups)
      for (const v of values) {
        const text = jobseekerOptionLabel(group, v, fr);
        expect(text, `${group} ${v}`).not.toMatch(/^MISSING/);
        expect(text, `${group} ${v}`).not.toBe("");
      }
    expect(jobseekerOptionLabel("experience", "6-12 Months", fr)).toBe(
      "6-12 mois"
    );
    expect(jobseekerOptionLabel("paymentMethod", "SIN and cash", fr)).toBe(
      "NAS et comptant"
    );
    expect(jobseekerOptionLabel("verificationStatus", "verified", fr)).toBe(
      "Vérifié"
    );
  });

  it("a value it does not know is shown as it is, and nothing gives nothing", () => {
    expect(jobseekerOptionLabel("experience", "1 year", fr)).toBe("1 year");
    expect(jobseekerOptionLabel("licenseType", "G", fr)).toBe("G");
    expect(jobseekerOptionLabel("licenseType", null, fr)).toBe("");
    expect(jobseekerOptionLabel("licenseType", undefined, fr)).toBe("");
    expect(jobseekerOptionLabel("licenseType", "", fr)).toBe("");
  });
});
