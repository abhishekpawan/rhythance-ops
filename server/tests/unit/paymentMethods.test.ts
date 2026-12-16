// R-9: the two payment-method rules the jobseeker profile's pay fields hang on (`server/src/utils/paymentMethods.ts`,
// used by the profile create and update routes; the client keeps a copy in `lib/hybridPayrollSplit.ts`). The expected
// values are today's answers, odd ones included: the match is exact (case and spaces), and "Cheque" or a corporation
// method does not use the cash deduction.
import { describe, expect, it } from "vitest";
import {
  isHybridPaymentMethod,
  profileUsesCashDeduction,
} from "../../src/utils/paymentMethods";
import { isHybridPaymentMethod as clientIsHybrid } from "../../../client/src/lib/hybridPayrollSplit";

const METHODS = [
  "SIN-Direct Deposit",
  "Cash",
  "e-Transfer",
  "SIN and cash",
  "SIN and e-Transfer",
  "Corporation-Direct Deposit",
  "Cheque",
  "cash",
  "Cash ",
  "",
  "SIN",
];

describe("profileUsesCashDeduction", () => {
  it("is true for cash, e-Transfer and the two hybrid methods only", () => {
    expect(METHODS.filter((m) => profileUsesCashDeduction(m))).toEqual([
      "Cash",
      "e-Transfer",
      "SIN and cash",
      "SIN and e-Transfer",
    ]);
  });
  it("is false for nothing, null and undefined", () => {
    expect(profileUsesCashDeduction(undefined)).toBe(false);
    expect(profileUsesCashDeduction(null)).toBe(false);
  });
});

describe("isHybridPaymentMethod", () => {
  it("is true for the two SIN-plus methods only, and the client's copy agrees on every method", () => {
    expect(METHODS.filter((m) => isHybridPaymentMethod(m))).toEqual([
      "SIN and cash",
      "SIN and e-Transfer",
    ]);
    for (const m of [...METHODS, undefined, null])
      expect(clientIsHybrid(m as string | undefined), String(m)).toBe(
        isHybridPaymentMethod(m)
      );
  });
  it("is false for nothing", () => {
    expect(isHybridPaymentMethod(undefined)).toBe(false);
    expect(isHybridPaymentMethod(null)).toBe(false);
  });
});
