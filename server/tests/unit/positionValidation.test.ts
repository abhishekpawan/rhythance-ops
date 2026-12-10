// The checks the position create and update routes share (services/position.validation.ts, moved out of
// routes/positions.ts by R-8s, where each was written twice: POST and PUT): every branch, with today's answers, the odd
// ones included (marked "odd"). A case that changes here changes which saves the server refuses or what it stores:
// stop and ask. The module imports nothing that reaches Supabase, so it needs no fake values.
import { describe, expect, it } from "vitest";
import {
  POSITION_REQUIRED_FIELDS,
  cleanPositionPayload,
  endDateIsNotAfterStartDate,
  findMissingRequiredField,
  hasNoDocumentRequired,
  resolveSubcategoryDetails,
} from "../../src/services/position.validation.js";

const complete = () =>
  Object.fromEntries(
    POSITION_REQUIRED_FIELDS.map((f) => [f, `value of ${f}`])
  ) as any;

describe("POSITION_REQUIRED_FIELDS", () => {
  it("is the 19 fields, in the order they are checked", () => {
    expect(POSITION_REQUIRED_FIELDS).toEqual([
      "client",
      "title",
      "startDate",
      "description",
      "streetAddress",
      "city",
      "province",
      "postalCode",
      "employmentTerm",
      "employmentType",
      "positionCategory",
      "experience",
      "payrateType",
      "numberOfPositions",
      "regularPayRate",
      "billRate",
      "preferredPaymentMethod",
      "terms",
      "notes",
    ]);
    expect(POSITION_REQUIRED_FIELDS).toHaveLength(19);
  });
  it("does not ask for endDate, markup, the pay rates of overtime or the documents", () => {
    for (const field of [
      "endDate",
      "markup",
      "premiumPayRate",
      "documentsRequired",
    ]) {
      expect(POSITION_REQUIRED_FIELDS).not.toContain(field);
    }
  });
});

describe("cleanPositionPayload", () => {
  it("returns a copy and never changes what it was given", () => {
    const input = {
      title: "T",
      clientName: "Apex",
      startDate: "",
      isSubcategoryForm: true,
      subcategoryPositionDetails: [],
    } as any;
    const { cleanedData } = cleanPositionPayload(input);
    expect(cleanedData).not.toBe(input);
    expect(input).toEqual({
      title: "T",
      clientName: "Apex",
      startDate: "",
      isSubcategoryForm: true,
      subcategoryPositionDetails: [],
    });
  });
  it("removes clientName, isSubcategoryForm and the subcategory rows, and hands the rows back", () => {
    const rows = [{ subcategoryPosition: "A" }];
    const { cleanedData, detailPayload } = cleanPositionPayload({
      title: "T",
      clientName: "Apex",
      isSubcategoryForm: true,
      subcategoryPositionDetails: rows,
    } as any);
    expect(cleanedData).toEqual({ title: "T" });
    expect(detailPayload).toBe(rows);
  });
  it("without rows, detailPayload is undefined", () => {
    expect(
      cleanPositionPayload({ title: "T" } as any).detailPayload
    ).toBeUndefined();
  });
  it("a clientName of null or '' is removed too", () => {
    for (const clientName of [null, ""]) {
      const { cleanedData } = cleanPositionPayload({ clientName } as any);
      expect("clientName" in cleanedData).toBe(false);
    }
  });
  it("odd: a clientName that is undefined stays as a key", () => {
    const { cleanedData } = cleanPositionPayload({
      clientName: undefined,
    } as any);
    expect("clientName" in cleanedData).toBe(true);
  });
  it("an empty start, end or completion date becomes undefined, the key staying", () => {
    const { cleanedData } = cleanPositionPayload({
      startDate: "",
      endDate: "",
      projCompDate: "",
    } as any);
    expect(cleanedData).toEqual({
      startDate: undefined,
      endDate: undefined,
      projCompDate: undefined,
    });
    expect(Object.keys(cleanedData).sort()).toEqual([
      "endDate",
      "projCompDate",
      "startDate",
    ]);
  });
  it("a date with a value, a space or null is not touched; numberOfPositions is not converted here", () => {
    const { cleanedData } = cleanPositionPayload({
      startDate: "2026-06-10",
      endDate: " ",
      projCompDate: null,
      numberOfPositions: "5",
    } as any);
    expect(cleanedData).toEqual({
      startDate: "2026-06-10",
      endDate: " ",
      projCompDate: null,
      numberOfPositions: "5",
    });
  });
});

describe("endDateIsNotAfterStartDate", () => {
  const check = (startDate?: string, endDate?: string) =>
    endDateIsNotAfterStartDate({ startDate, endDate } as any);
  it("is false when a date is missing", () => {
    expect(check(undefined, undefined)).toBe(false);
    expect(check("2026-06-10", undefined)).toBe(false);
    expect(check(undefined, "2026-06-01")).toBe(false);
    expect(check("", "2026-06-01")).toBe(false);
  });
  it("is true when the end is the same day or earlier", () => {
    expect(check("2026-06-10", "2026-06-10")).toBe(true);
    expect(check("2026-06-10", "2026-06-09")).toBe(true);
    expect(check("2026-06-10", "2025-01-01")).toBe(true);
  });
  it("is false when the end is later, even by a second", () => {
    expect(check("2026-06-10", "2026-06-11")).toBe(false);
    expect(check("2026-06-10T10:00:00Z", "2026-06-10T10:00:01Z")).toBe(false);
    expect(check("2026-06-10T10:00:00Z", "2026-06-10T10:00:00Z")).toBe(true);
  });
  it("compares moments, so a date and a timestamp of that day are equal", () => {
    expect(check("2026-06-10", "2026-06-10T00:00:00.000Z")).toBe(true);
  });
  it("odd: a date that is not a date is never 'not after': the answer is false", () => {
    expect(check("garbage", "2026-06-01")).toBe(false);
    expect(check("2026-06-10", "garbage")).toBe(false);
  });
});

describe("resolveSubcategoryDetails", () => {
  const row = (label: string, extra: object = {}) => ({
    subcategoryPosition: label,
    payrateType: "Hourly",
    numberOfPositions: 2,
    regularPayRate: "20",
    premiumPayRate: "25",
    markup: "10",
    billRate: "22",
    ...extra,
  });
  it("a position that is not a subcategory: ok, no rows, nothing changed (rows given are ignored)", () => {
    const cleaned = { isSubcategory: false, title: "T" } as any;
    const result = resolveSubcategoryDetails(cleaned, [row("A")] as any);
    expect(result).toEqual({ ok: true, orderedRows: undefined });
    expect(cleaned).toEqual({ isSubcategory: false, title: "T" });
    expect(resolveSubcategoryDetails({} as any, undefined)).toEqual({
      ok: true,
      orderedRows: undefined,
    });
  });
  it("a subcategory position: the rows in the order of the labels, the first copied onto the main position", () => {
    const cleaned = {
      isSubcategory: true,
      subcategoryPosition: ["A", "B"],
    } as any;
    const a = row("A", { billRate: "30", numberOfPositions: "4" });
    const b = row("B");
    const result = resolveSubcategoryDetails(cleaned, [b, a] as any);
    expect(result).toEqual({ ok: true, orderedRows: [a, b] });
    expect(cleaned.billRate).toBe("30");
    expect(cleaned.numberOfPositions).toBe(4);
    expect(cleaned.payrateType).toBe("Hourly");
    expect(cleaned.regularPayRate).toBe("20");
    expect(cleaned.premiumPayRate).toBe("25");
    expect(cleaned.markup).toBe("10");
  });
  it("a subcategory position with a refused row: the message, and the main position untouched", () => {
    const cleaned = { isSubcategory: true, subcategoryPosition: ["A"] } as any;
    expect(
      resolveSubcategoryDetails(cleaned, [row("A", { billRate: "" })] as any)
    ).toEqual({
      ok: false,
      error: "billRate is required for each subcategory position row",
    });
    expect(cleaned).toEqual({
      isSubcategory: true,
      subcategoryPosition: ["A"],
    });
  });
  it("the messages for no label, no rows and a wrong row count", () => {
    expect(
      resolveSubcategoryDetails({ isSubcategory: true } as any, [])
    ).toEqual({
      ok: false,
      error: "subcategoryPosition must have at least one label",
    });
    expect(
      resolveSubcategoryDetails(
        { isSubcategory: true, subcategoryPosition: ["A"] } as any,
        undefined
      )
    ).toEqual({
      ok: false,
      error:
        "subcategoryPositionDetails must have exactly one row per selected subcategory position type",
    });
  });
});

describe("findMissingRequiredField", () => {
  it("a complete position: undefined", () => {
    expect(findMissingRequiredField(complete())).toBeUndefined();
  });
  it("names the field that is missing, for each of the 19", () => {
    for (const field of POSITION_REQUIRED_FIELDS) {
      const body = complete();
      delete body[field];
      expect(findMissingRequiredField(body), field).toBe(field);
    }
  });
  it("answers with the first one in the list when several are missing", () => {
    const body = complete();
    delete body.notes;
    delete body.title;
    delete body.city;
    expect(findMissingRequiredField(body)).toBe("title");
  });
  it("odd: '', null, undefined, false and 0 all count as missing (a pay rate or a number of 0 is refused)", () => {
    for (const value of ["", null, undefined, false, 0]) {
      const body = complete();
      body.numberOfPositions = value;
      expect(findMissingRequiredField(body), String(value)).toBe(
        "numberOfPositions"
      );
    }
    const rate = complete();
    rate.regularPayRate = 0;
    expect(findMissingRequiredField(rate)).toBe("regularPayRate");
  });
  it("odd: '0' and ' ' count as present", () => {
    const body = complete();
    body.regularPayRate = "0";
    body.notes = " ";
    expect(findMissingRequiredField(body)).toBeUndefined();
  });
  it("fields that are not on the list never count", () => {
    expect(
      findMissingRequiredField({
        ...complete(),
        endDate: undefined,
        markup: "",
      })
    ).toBeUndefined();
  });
});

describe("hasNoDocumentRequired", () => {
  it("a regular position with no documents object: true", () => {
    expect(hasNoDocumentRequired({} as any)).toBe(true);
    expect(hasNoDocumentRequired({ documentsRequired: null } as any)).toBe(
      true
    );
  });
  it("a regular position with every document false: true", () => {
    expect(
      hasNoDocumentRequired({
        documentsRequired: { license: false, sin: false, resume: false },
      } as any)
    ).toBe(true);
    expect(hasNoDocumentRequired({ documentsRequired: {} } as any)).toBe(true);
  });
  it("a regular position with one document true: false", () => {
    expect(
      hasNoDocumentRequired({
        documentsRequired: { license: false, sin: true },
      } as any)
    ).toBe(false);
  });
  it("odd: only the value true counts; 'true', 1 and 'yes' do not", () => {
    for (const value of ["true", 1, "yes"]) {
      expect(
        hasNoDocumentRequired({ documentsRequired: { sin: value } } as any),
        String(value)
      ).toBe(true);
    }
  });
  it("a subcategory position is never refused for its documents", () => {
    expect(hasNoDocumentRequired({ isSubcategory: true } as any)).toBe(false);
    expect(
      hasNoDocumentRequired({
        isSubcategory: true,
        documentsRequired: {},
      } as any)
    ).toBe(false);
  });
});
