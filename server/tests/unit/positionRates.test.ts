// The arithmetic of the position form's pay rate, markup and bill rate (R-8b step 6: one copy for the form and for each
// row of a subcategory position). Money: every expected figure is worked out by hand here, to the cent, and the odd cases
// are today's answers. The browser side of it is the journeys' request bodies (`positions-create.spec.ts`).
import { describe, expect, it } from "vitest";
import { rateChange } from "../../../client/src/pages/PositionManagement/positionRates";

const bill = (value: string) => ({ target: "billRate", value, validate: true });
const markupIs = (value: string) => ({
  target: "markup",
  value,
  validate: false,
});

describe("markup edited: the bill rate follows (pay x (1 + markup / 100), two decimals)", () => {
  // pay, markup, bill: the cases of the create journey, where a cent is decided by the half
  const cases: Array<[string, string, string]> = [
    ["20", "75", "35.00"],
    ["20.50", "70.73", "35.00"], // 20.50 x 1.7073 = 34.99965
    ["19.99", "33.5", "26.69"], // 19.99 x 1.335 = 26.68665
    ["15", "12.5", "16.88"], // 15 x 1.125 = 16.875, exactly half: rounds up
    ["10.05", "10", "11.06"], // 10.05 x 1.1 = 11.055
    ["20", "0", "20.00"], // a markup of 0 is a value
    ["20", "-10", "18.00"], // so is a negative one
    ["0.01", "100", "0.02"],
    ["1234567.89", "50", "1851851.83"], // odd: 1,851,851.835 by hand, but the float is just under the half, so it rounds down
  ];
  for (const [pay, markup, expected] of cases)
    it(`pay ${pay} and markup ${markup} make ${expected}`, () => {
      expect(
        rateChange("markup", { regularPayRate: pay, markup, billRate: "" })
      ).toEqual(bill(expected));
    });
  it("a pay rate that is 0, empty, negative or not a number changes nothing", () => {
    for (const pay of ["0", "", "-5", "abc", undefined, null])
      expect(
        rateChange("markup", { regularPayRate: pay, markup: "75" })
      ).toBeNull();
  });
  it("an empty markup or one that is not a number changes nothing", () => {
    for (const markup of ["", "abc", undefined, null])
      expect(
        rateChange("markup", { regularPayRate: "20", markup, billRate: "35" })
      ).toBeNull();
  });
});

describe("bill rate edited: the markup follows ((bill - pay) / pay x 100, two decimals)", () => {
  const cases: Array<[string, string, string]> = [
    ["20", "35", "75.00"],
    ["19.99", "26.69", "33.52"], // 6.70 / 19.99 = 33.5168 %
    ["15", "16.88", "12.53"], // 1.88 / 15 = 12.5333 %
    ["10.05", "11.06", "10.05"], // 1.01 / 10.05 = 10.0498 %
    ["20", "20", "0.00"],
    ["20", "10", "-50.00"], // a bill rate under the pay rate gives a negative markup
  ];
  for (const [pay, billRate, expected] of cases)
    it(`pay ${pay} and bill rate ${billRate} make a markup of ${expected}`, () => {
      expect(
        rateChange("billRate", { regularPayRate: pay, markup: "", billRate })
      ).toEqual(markupIs(expected));
    });
  it("a bill rate of 0, empty, negative or not a number changes nothing; so does a pay rate of 0", () => {
    for (const billRate of ["0", "", "-3", "abc", undefined])
      expect(
        rateChange("billRate", { regularPayRate: "20", billRate })
      ).toBeNull();
    expect(
      rateChange("billRate", { regularPayRate: "0", billRate: "35" })
    ).toBeNull();
  });
});

describe("pay rate edited: the bill rate follows the markup, else the markup follows the bill rate", () => {
  it("with a markup, the bill rate follows it (the markup wins when both are there)", () => {
    expect(
      rateChange("regularPayRate", {
        regularPayRate: "22",
        markup: "75",
        billRate: "35",
      })
    ).toEqual(bill("38.50"));
    expect(
      rateChange("regularPayRate", { regularPayRate: "20", markup: "0" })
    ).toEqual(bill("20.00"));
  });
  it("with no markup (empty, or not a number) and a bill rate above 0, the markup follows it", () => {
    for (const markup of ["", "abc", undefined, null])
      expect(
        rateChange("regularPayRate", {
          regularPayRate: "25",
          markup,
          billRate: "30",
        })
      ).toEqual(markupIs("20.00"));
  });
  it("with neither, or a pay rate that is not above 0, nothing changes", () => {
    expect(
      rateChange("regularPayRate", {
        regularPayRate: "25",
        markup: "",
        billRate: "",
      })
    ).toBeNull();
    expect(
      rateChange("regularPayRate", { regularPayRate: "25", billRate: "0" })
    ).toBeNull();
    for (const pay of ["0", "", "-1", "abc"])
      expect(
        rateChange("regularPayRate", {
          regularPayRate: pay,
          markup: "75",
          billRate: "35",
        })
      ).toBeNull();
  });
});

describe("odd: what is read as a number", () => {
  it("parseFloat reads the front of a text: '12abc' is 12, ' 12 ' is 12, '1e3' is 1000", () => {
    expect(
      rateChange("markup", { regularPayRate: "20", markup: "12abc" })
    ).toEqual(bill("22.40"));
    expect(
      rateChange("markup", { regularPayRate: " 12 ", markup: "50" })
    ).toEqual(bill("18.00"));
    expect(
      rateChange("markup", { regularPayRate: "1e3", markup: "10" })
    ).toEqual(bill("1100.00"));
  });
  it("a field the rules do not name changes nothing", () => {
    for (const field of ["city", "title", "", undefined])
      expect(
        rateChange(field, {
          regularPayRate: "20",
          markup: "75",
          billRate: "35",
        })
      ).toBeNull();
  });
});
