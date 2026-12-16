// R-9: the field checks the Create Profile form runs on a SIN, a date of birth and a work permit number
// (`client/src/utils/validation.ts`, used by PersonalInfoForm and ProfileCreate; Sign-up shares `isValidPhoneNumber`).
// The expected values are today's answers: a SIN is checked with the Luhn rule and may not start with 0 or 8, an
// empty value always passes (the "required" rule is elsewhere), a date of birth is checked against today in Toronto.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getMaxDobDate,
  isValidCanadianPhone,
  isValidIndianPhone,
  isValidPhoneNumber,
  validateDOB,
  validateSIN,
  validateUCI,
} from "../../../client/src/utils/validation";

beforeEach(() => {
  // 10:00 on 17 November 2026 in Toronto
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-17T15:00:00.000Z"));
});
afterEach(() => vi.useRealTimers());

describe("validateSIN", () => {
  it("accepts an empty value and a nine-digit number whose check digit is right", () => {
    expect(validateSIN("")).toEqual({ isValid: true });
    expect(validateSIN("130692544")).toEqual({ isValid: true });
    expect(validateSIN(130692544)).toEqual({ isValid: true });
    expect(validateSIN("900000000").isValid).toBe(false);
  });
  it("says why a number is refused, in this order: characters, length, first digit, check digit", () => {
    expect(validateSIN("130 692 544")).toEqual({
      isValid: false,
      errorMessage: "SIN must contain only numbers (no spaces or dashes)",
    });
    expect(validateSIN("13069254")).toEqual({
      isValid: false,
      errorMessage: "SIN must be exactly 9 digits",
    });
    expect(validateSIN("1306925444").errorMessage).toBe(
      "SIN must be exactly 9 digits"
    );
    expect(validateSIN("046454286").errorMessage).toBe(
      "SIN cannot start with 0 or 8"
    );
    expect(validateSIN("800000000").errorMessage).toBe(
      "SIN cannot start with 0 or 8"
    );
    expect(validateSIN("130692545")).toEqual({
      isValid: false,
      errorMessage: "Invalid SIN (check digit validation failed)",
    });
  });
  it("a number given as a number loses its leading zeros (and so is a different, shorter number)", () => {
    expect(validateSIN(46454286).errorMessage).toBe(
      "SIN must be exactly 9 digits"
    );
    expect(validateSIN(0)).toEqual({ isValid: true });
  });
  it("a temporary resident's SIN (it starts with 9) is held to the same rule", () => {
    // 9 0 0 0 0 0 0 0 check: digits 9,0,0,0,0,0,0,0 -> 9 + 0*... sum = 9, so the check digit is 1
    expect(validateSIN("900000001")).toEqual({ isValid: true });
    expect(validateSIN("900000002").isValid).toBe(false);
  });
});

describe("validateUCI", () => {
  it("is empty, 8 digits or 10 digits and nothing else", () => {
    expect(validateUCI("")).toEqual({ isValid: true });
    expect(validateUCI("12345678")).toEqual({ isValid: true });
    expect(validateUCI("1234567890")).toEqual({ isValid: true });
    expect(validateUCI(12345678)).toEqual({ isValid: true });
    expect(validateUCI("123456789").errorMessage).toBe(
      "UCI must be exactly 8 or 10 digits"
    );
    expect(validateUCI("1234567").errorMessage).toBe(
      "UCI must be exactly 8 or 10 digits"
    );
    expect(validateUCI("1234-5678").errorMessage).toBe(
      "UCI must contain only numbers (no spaces or dashes)"
    );
  });
});

describe("validateDOB and getMaxDobDate", () => {
  it("the youngest allowed person was born on this day 18 years ago (Toronto date)", () => {
    expect(getMaxDobDate()).toBe("2008-11-17");
    expect(validateDOB("2008-11-17")).toEqual({ isValid: true });
    expect(validateDOB("2008-11-18")).toEqual({
      isValid: false,
      errorMessage: "Must be at least 18 years old",
    });
  });
  it("a date in the future, a date that is not a date, and an empty value", () => {
    expect(validateDOB("2026-11-18").errorMessage).toBe(
      "Date of birth cannot be in the future"
    );
    expect(validateDOB("2027-01-01").errorMessage).toBe(
      "Date of birth cannot be in the future"
    );
    expect(validateDOB("not a date")).toEqual({
      isValid: false,
      errorMessage: "Invalid date format",
    });
    expect(validateDOB("")).toEqual({ isValid: true });
    expect(validateDOB("1990-05-05")).toEqual({ isValid: true });
  });
  it("it is Toronto's date that counts: late on 17 November in Toronto is already the 18th in UTC", () => {
    vi.setSystemTime(new Date("2026-11-18T03:30:00.000Z")); // 22:30 on the 17th in Toronto
    expect(getMaxDobDate()).toBe("2008-11-17");
  });
});

describe("phone numbers", () => {
  it("a Canadian number has 11 digits with the 1 first and an area code and exchange that start with 2-9", () => {
    expect(isValidCanadianPhone("+1 416 555 0100")).toBe(true);
  });
  it("is checked on the digits only", () => {
    expect(isValidCanadianPhone("+1 (416) 555-0100")).toBe(
      isValidCanadianPhone("14165550100")
    );
    expect(isValidCanadianPhone("4165550100")).toBe(false);
    expect(isValidCanadianPhone("+1 116 555 0100")).toBe(false);
    expect(isValidCanadianPhone("+1 416 155 0100")).toBe(false);
    expect(isValidCanadianPhone("")).toBe(false);
  });
  it("an Indian number has 12 digits with the 91 first and a mobile first digit 6-9", () => {
    expect(isValidIndianPhone("+91 98765 43210")).toBe(true);
    expect(isValidIndianPhone("+91 58765 43210")).toBe(false);
    expect(isValidIndianPhone("9876543210")).toBe(false);
  });
  it("isValidPhoneNumber picks by country and, for any other country, accepts either", () => {
    expect(isValidPhoneNumber("", "CA")).toBe(false);
    expect(isValidPhoneNumber("+91 98765 43210", "ca")).toBe(false);
    expect(isValidPhoneNumber("+91 98765 43210", "India")).toBe(true);
    expect(isValidPhoneNumber("+91 98765 43210", "FR")).toBe(true);
    expect(isValidPhoneNumber("+1 416 555 0100", "FR")).toBe(
      isValidCanadianPhone("+1 416 555 0100")
    );
  });
});
