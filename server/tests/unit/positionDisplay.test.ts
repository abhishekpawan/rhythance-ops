// R-8: the pure functions of the position screens that the Create, Edit, View and Matching pages share:
// `client/src/utils/positionDisplay.ts` (how a subcategory position's types are read and shown) and
// `client/src/pages/PositionManagement/positionCreateUtils.ts` (what the create form is filled with from a stored
// position). The pay rate shown in the matching dropdown is a money text: two decimals, as the cent.
import { describe, expect, it } from "vitest";
import {
  getPositionDisplayTitle,
  normalizeSubcategoryPositionArray,
  positionMatchingStyleDropdownSublabel,
} from "../../../client/src/utils/positionDisplay";
import {
  convertPositionToFormData,
  defaultSubcategoryDetailRow,
  readIsSubcategory,
} from "../../../client/src/pages/PositionManagement/positionCreateUtils";

describe("normalizeSubcategoryPositionArray", () => {
  it("an array of labels: each cleaned of spaces and quotes, empty ones dropped", () => {
    expect(
      normalizeSubcategoryPositionArray([" A ", '"B"', "'C'", "", "  "])
    ).toEqual(["A", "B", "C"]);
  });
  it("a text: a JSON array, a postgres array literal, or labels split at commas", () => {
    expect(normalizeSubcategoryPositionArray('["A","B"]')).toEqual(["A", "B"]);
    expect(normalizeSubcategoryPositionArray('{"A","B C"}')).toEqual([
      "A",
      "B C",
    ]);
    expect(normalizeSubcategoryPositionArray("A, B ,,C")).toEqual([
      "A",
      "B",
      "C",
    ]);
    expect(normalizeSubcategoryPositionArray("Miles")).toEqual(["Miles"]);
  });
  it("a broken JSON array falls back to commas, and an array holding texts splits them too", () => {
    expect(normalizeSubcategoryPositionArray("[A, B]")).toEqual(["[A", "B]"]);
    expect(normalizeSubcategoryPositionArray(["A,B", "C"])).toEqual([
      "A",
      "B",
      "C",
    ]);
  });
  it("nothing, or a type that is not a list or a text, is no label; a number inside a list is a label", () => {
    for (const v of [null, undefined, "", "  ", 5, {}, true])
      expect(normalizeSubcategoryPositionArray(v), String(v)).toEqual([]);
    expect(normalizeSubcategoryPositionArray([1, 2])).toEqual(["1", "2"]);
  });
});

describe("getPositionDisplayTitle", () => {
  it("an ordinary position shows its title, trimmed; no title shows the fallback", () => {
    expect(getPositionDisplayTitle({ title: " Loader " })).toBe("Loader");
    expect(getPositionDisplayTitle({ title: "  " })).toBe("Unknown Position");
    expect(getPositionDisplayTitle({}, "None")).toBe("None");
  });
  it("a subcategory position with labels shows them after the title, from either spelling of the fields", () => {
    expect(
      getPositionDisplayTitle({
        title: "Warehouse",
        isSubcategory: true,
        subcategoryPosition: ["Training", "Orientation"],
      })
    ).toBe("Warehouse - (Subcategory - Training, Orientation)");
    expect(
      getPositionDisplayTitle({
        title: "Warehouse",
        is_subcategory: true,
        subcategory_position: '["Training"]',
      })
    ).toBe("Warehouse - (Subcategory - Training)");
  });
  it("a subcategory position with no labels, or labels on an ordinary position, shows the plain title", () => {
    expect(
      getPositionDisplayTitle({
        title: "W",
        isSubcategory: true,
        subcategoryPosition: [],
      })
    ).toBe("W");
    expect(
      getPositionDisplayTitle({
        title: "W",
        isSubcategory: false,
        subcategoryPosition: ["A"],
      })
    ).toBe("W");
  });
});

describe("positionMatchingStyleDropdownSublabel", () => {
  const t = (key: string) =>
    ({
      "positionMatching.payRateLabel": "Pay Rate",
      "positionMatching.notSpecified": "N/S",
      "positionMatching.unknownCity": "?city",
      "positionMatching.unknownProvince": "?prov",
    })[key] ?? key;
  it("the pay rate with two decimals (to the cent), the number, the category and the place", () => {
    expect(
      positionMatchingStyleDropdownSublabel(
        {
          regularPayRate: "20",
          positionNumber: "NW-7",
          positionCategory: "Warehouse",
          city: "Toronto",
          province: "ON",
        },
        t
      )
    ).toBe("Pay Rate: $20.00 | NW-7 | Warehouse | Toronto, ON");
  });
  it("the rate is rounded the way a number is written with toFixed(2): 20.505 shows $20.50 (the stored text is 20.504999...), 12.345 shows $12.35, 1.005 shows $1.00", () => {
    const pay = (v: string) =>
      positionMatchingStyleDropdownSublabel({ regularPayRate: v }, t).split(
        " | "
      )[0];
    expect(pay("20.505")).toBe("Pay Rate: $20.50");
    expect(pay("12.345")).toBe("Pay Rate: $12.35");
    expect(pay("1.005")).toBe("Pay Rate: $1.00");
    expect(pay("0.125")).toBe("Pay Rate: $0.13");
  });
  it("a rate that is empty or not a number is $0.00; anything missing says so in the page's words", () => {
    expect(
      positionMatchingStyleDropdownSublabel({ regularPayRate: "abc" }, t)
    ).toBe("Pay Rate: $0.00 | N/S | N/S | ?city, ?prov");
    expect(
      positionMatchingStyleDropdownSublabel({ regularPayRate: null }, t)
    ).toBe("Pay Rate: $0.00 | N/S | N/S | ?city, ?prov");
    expect(
      positionMatchingStyleDropdownSublabel({ regularPayRate: "1e2" }, t)
    ).toContain("$100.00");
  });
});

describe("convertPositionToFormData", () => {
  it("the stored row's names become the form's (snake case to camel case) and the client id becomes `client`", () => {
    const form = convertPositionToFormData({
      client_id: "c-1",
      start_date: "2026-09-01",
      regular_pay_rate: "20",
      show_on_job_portal: true,
    }) as unknown as Record<string, unknown>;
    expect(form).toMatchObject({
      client: "c-1",
      startDate: "2026-09-01",
      regularPayRate: "20",
      showOnJobPortal: true,
      isSubcategoryForm: false,
      subcategoryPosition: [],
    });
  });
  it("a subcategory row with detail rows: the labels come from the rows", () => {
    const form = convertPositionToFormData({
      is_subcategory: true,
      subcategory_position_details: [
        { subcategoryPosition: "Training", regularPayRate: "18" },
        { subcategory_position: "Safety", regularPayRate: "19" },
      ],
    }) as unknown as Record<string, unknown>;
    expect(form.subcategoryPosition).toEqual(["Training", "Safety"]);
    expect(form.isSubcategoryForm).toBe(true);
  });
  it("a subcategory row with labels and no detail rows: one detail row per label, built from the row's own rates, as text", () => {
    const form = convertPositionToFormData({
      is_subcategory: true,
      subcategory_position: '["Training","Safety"]',
      payrate_type: "Hourly",
      number_of_positions: 3,
      regular_pay_rate: "18.10",
      markup: "75",
      bill_rate: "31.675",
    }) as unknown as Record<string, any>;
    expect(form.subcategoryPosition).toEqual(["Training", "Safety"]);
    expect(form.subcategoryPositionDetails).toEqual([
      {
        subcategoryPosition: "Training",
        payrateType: "Hourly",
        numberOfPositions: 3,
        regularPayRate: "18.10",
        premiumPayRate: "",
        markup: "75",
        billRate: "31.675",
      },
      {
        subcategoryPosition: "Safety",
        payrateType: "Hourly",
        numberOfPositions: 3,
        regularPayRate: "18.10",
        premiumPayRate: "",
        markup: "75",
        billRate: "31.675",
      },
    ]);
  });
  it("a detail row with no labels is built from a missing number of positions as 1", () => {
    const form = convertPositionToFormData({
      subcategory_position: ["A"],
    }) as unknown as Record<string, any>;
    expect(form.subcategoryPositionDetails[0]).toMatchObject({
      numberOfPositions: 1,
      regularPayRate: "",
      billRate: "",
    });
  });
});

describe("defaultSubcategoryDetailRow and readIsSubcategory", () => {
  it("a new detail row for a label: the first pay rate type, one position, empty rates", () => {
    expect(defaultSubcategoryDetailRow("Training")).toMatchObject({
      subcategoryPosition: "Training",
      numberOfPositions: 1,
      regularPayRate: "",
      premiumPayRate: "",
      markup: "",
      billRate: "",
    });
  });
  it("the flag is true only when the value is exactly true, under either name", () => {
    expect(readIsSubcategory({ isSubcategory: true })).toBe(true);
    expect(readIsSubcategory({ is_subcategory: true })).toBe(true);
    expect(readIsSubcategory({ isSubcategory: "true" })).toBe(false);
    expect(readIsSubcategory({})).toBe(false);
  });
});
