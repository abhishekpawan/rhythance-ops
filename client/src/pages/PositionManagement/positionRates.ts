// The arithmetic between the pay rate, the markup and the bill rate on the position form (R-8b step 6). The form and each
// row of a subcategory position wrote the same four branches by hand; this is the one copy. It decides what to set; the
// hook (`hooks/usePositionRateCalculations.ts`) does the setting. Money: every figure is `toFixed(2)`, as before.

export type RateField = "markup" | "billRate" | "regularPayRate";

/** The three boxes as the form holds them (text). */
export interface RateInputs {
  regularPayRate?: string | null;
  markup?: string | null;
  billRate?: string | null;
}

/** What to write into the other box: the box, its new text, and whether the form checks it afterwards. */
export interface RateChange {
  target: "markup" | "billRate";
  value: string;
  validate: boolean;
}

const billRateFor = (payRate: number, markup: number): RateChange => ({
  target: "billRate",
  value: (payRate * (1 + markup / 100)).toFixed(2),
  validate: true,
});

const markupFor = (payRate: number, billRate: number): RateChange => ({
  target: "markup",
  value: (((billRate - payRate) / payRate) * 100).toFixed(2),
  validate: false,
});

/**
 * What changes when the person edits `field`, or null when nothing does:
 * - markup edited: the bill rate follows (pay x (1 + markup / 100)), when the pay rate is above 0 and the markup a number;
 * - bill rate edited: the markup follows ((bill - pay) / pay x 100), when the pay rate and the bill rate are above 0;
 * - pay rate edited (above 0): the bill rate follows the markup when there is a markup (a number); otherwise the markup
 *   follows the bill rate when that is above 0. An empty box counts as "no value" (a markup of 0 is a value).
 */
export function rateChange(
  field: string | undefined,
  rates: RateInputs
): RateChange | null {
  const payRate = parseFloat(rates.regularPayRate || "0");
  const markup = rates.markup ? parseFloat(rates.markup) : null;
  const billRate = rates.billRate ? parseFloat(rates.billRate) : null;
  const hasMarkup = markup !== null && !isNaN(markup);
  const hasBillRate = billRate !== null && !isNaN(billRate) && billRate > 0;

  if (field === "markup" && payRate > 0 && hasMarkup) {
    return billRateFor(payRate, markup);
  }
  if (field === "billRate" && payRate > 0 && hasBillRate) {
    return markupFor(payRate, billRate);
  }
  if (field === "regularPayRate" && payRate > 0) {
    if (hasMarkup) return billRateFor(payRate, markup);
    if (hasBillRate) return markupFor(payRate, billRate);
  }
  return null;
}
