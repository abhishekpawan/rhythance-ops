// R-8: the pure functions of server/src/subcategoryPositionDetails.ts, which POST and PUT /api/positions use for a
// subcategory (invoicing-only) position: the labels the form sends (read inside the check), the one-row-per-label check
// and the order, and the row copied onto the position itself. The rates are text and stay text: nothing here adds,
// rounds or converts a rate. (Three more functions that stood in this file, for a table migration 022 dropped, were
// dead code and went in the dead-code commit of R-8.)
import { describe, expect, it } from "vitest";
import {
  applyFirstSubcategoryDetailToMainPosition,
  validateSubcategoryPositionDetails,
} from "../../src/subcategoryPositionDetails.js";

const row = (over: Record<string, unknown> = {}) =>
  ({
    subcategoryPosition: "Training",
    payrateType: "Hourly",
    numberOfPositions: 1,
    regularPayRate: "18",
    premiumPayRate: "",
    markup: "75",
    billRate: "31.50",
    ...over,
  }) as never;

describe("the labels (read by validateSubcategoryPositionDetails)", () => {
  const labelsOf = (value: unknown, rowLabels: string[]) => {
    const v = validateSubcategoryPositionDetails(
      value,
      rowLabels.map((l) => row({ subcategoryPosition: l }))
    );
    return v.ok ? v.orderedRows.map((r) => r.subcategoryPosition) : v.error;
  };
  const NONE = "subcategoryPosition must have at least one label";
  it("an array: each label trimmed, empty ones dropped, anything else turned into text", () => {
    expect(labelsOf([" A ", "", "B", "  "], ["A", "B"])).toEqual(["A", "B"]);
    expect(labelsOf([1, "x"], ["1", "x"])).toEqual(["1", "x"]);
  });
  it("nothing: null, undefined, an empty text, spaces, a number and an object are no labels", () => {
    for (const v of [null, undefined, "", "   ", 5, {}, true])
      expect(labelsOf(v, ["A"]), String(v)).toBe(NONE);
  });
  it("a plain text is one label; a JSON array in a text is read, a broken one is one label", () => {
    expect(labelsOf(" Miles ", ["Miles"])).toEqual(["Miles"]);
    expect(labelsOf('["A"," B ",""]', ["A", "B"])).toEqual(["A", "B"]);
    expect(labelsOf("[A, B]", ["[A, B]"])).toEqual(["[A, B]"]);
    expect(labelsOf("[not json", ["[not json"])).toEqual(["[not json"]);
    // a postgres array literal is not read here (the client's own reader handles it): it stays one label
    expect(labelsOf('{"A","B"}', ['{"A","B"}'])).toEqual(['{"A","B"}']);
  });
});

describe("validateSubcategoryPositionDetails", () => {
  it("one valid row per label comes back in the order of the labels, whatever the order sent", () => {
    const rows = [
      row({ subcategoryPosition: "B" }),
      row({ subcategoryPosition: "A" }),
    ];
    const v = validateSubcategoryPositionDetails(["A", "B"], rows);
    expect(v.ok).toBe(true);
    if (v.ok)
      expect(v.orderedRows.map((r) => r.subcategoryPosition)).toEqual([
        "A",
        "B",
      ]);
  });
  it("labels and rows are matched after trimming the spaces", () => {
    const v = validateSubcategoryPositionDetails(
      [" A "],
      [row({ subcategoryPosition: "A " })]
    );
    expect(v.ok).toBe(true);
  });
  it("each refusal says why, in the order the checks run", () => {
    const fail = (labels: unknown, details: unknown) => {
      const v = validateSubcategoryPositionDetails(labels, details as never);
      return v.ok ? "ok" : v.error;
    };
    expect(fail([], [row()])).toBe(
      "subcategoryPosition must have at least one label"
    );
    expect(fail(undefined, [row()])).toBe(
      "subcategoryPosition must have at least one label"
    );
    expect(fail(["A", "B"], [row({ subcategoryPosition: "A" })])).toBe(
      "subcategoryPositionDetails must have exactly one row per selected subcategory position type"
    );
    expect(fail(["A"], undefined)).toBe(
      "subcategoryPositionDetails must have exactly one row per selected subcategory position type"
    );
    expect(fail(["A"], [row({ subcategoryPosition: "  " })])).toBe(
      "Each detail row must include subcategoryPosition"
    );
    expect(
      fail(
        ["A", "A"],
        [row({ subcategoryPosition: "A" }), row({ subcategoryPosition: "A" })]
      )
    ).toBe('Duplicate detail row for "A"');
    expect(
      fail(
        ["A", "B"],
        [row({ subcategoryPosition: "A" }), row({ subcategoryPosition: "C" })]
      )
    ).toBe('Missing position details row for subcategory position "B"');
    expect(
      fail(["A"], [row({ subcategoryPosition: "A", payrateType: " " })])
    ).toBe("payrateType is required for each subcategory position row");
    expect(
      fail(["A"], [row({ subcategoryPosition: "A", numberOfPositions: 0 })])
    ).toBe(
      "numberOfPositions must be at least 1 for each subcategory position row"
    );
    expect(
      fail(["A"], [row({ subcategoryPosition: "A", numberOfPositions: null })])
    ).toBe(
      "numberOfPositions must be at least 1 for each subcategory position row"
    );
    expect(
      fail(["A"], [row({ subcategoryPosition: "A", regularPayRate: "" })])
    ).toBe("regularPayRate is required for each subcategory position row");
    expect(
      fail(["A"], [row({ subcategoryPosition: "A", billRate: undefined })])
    ).toBe("billRate is required for each subcategory position row");
  });
  it("a number of positions sent as text counts; a rate of 0 is text and passes", () => {
    const v = validateSubcategoryPositionDetails(
      ["A"],
      [
        row({
          subcategoryPosition: "A",
          numberOfPositions: "2",
          regularPayRate: "0",
          billRate: "0",
        }),
      ]
    );
    expect(v.ok).toBe(true);
  });
});

describe("applyFirstSubcategoryDetailToMainPosition", () => {
  it("copies the first row's pay, count and rates onto the position, the number as a number and the rates as they are", () => {
    const target: Record<string, unknown> = {
      title: "T",
      regularPayRate: "1",
      billRate: "2",
    };
    applyFirstSubcategoryDetailToMainPosition(
      target as never,
      row({
        numberOfPositions: "3",
        regularPayRate: "18.10",
        premiumPayRate: "1.5",
        markup: "70.5",
        billRate: "30.80",
      })
    );
    expect(target).toEqual({
      title: "T",
      payrateType: "Hourly",
      numberOfPositions: 3,
      regularPayRate: "18.10",
      premiumPayRate: "1.5",
      markup: "70.5",
      billRate: "30.80",
    });
  });
});
