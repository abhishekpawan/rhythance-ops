// DEV-13 (inbox 163): the dates the jobseeker profile view writes. A date with no time (date of birth, expiries, a
// position's start and end) is shown as stored; it used to be turned into midnight UTC and written in Toronto time,
// which is the evening before. A moment (created, updated) is still written in Toronto time.
import { describe, expect, it } from "vitest";
import {
  formatProfileDate,
  profileDay,
  profileMoment,
} from "../../../client/src/pages/JobseekerManagement/profileDates";

describe("formatProfileDate, a date without a time", () => {
  it("shows the stored calendar date, whatever the machine's time zone", () => {
    expect(formatProfileDate("1990-01-15", false)).toBe("1990-01-15");
    expect(formatProfileDate("1995-12-01", false)).toBe("1995-12-01");
    expect(formatProfileDate("2026-01-01", false)).toBe("2026-01-01");
    expect(formatProfileDate("2026-03-08", false)).toBe("2026-03-08");
  });

  it("keeps the day of a date stored with a midnight time", () => {
    expect(formatProfileDate("1990-01-15T00:00:00.000Z", false)).toBe(
      "1990-01-15"
    );
    expect(formatProfileDate("1990-01-15T00:00:00+00:00", false)).toBe(
      "1990-01-15"
    );
  });

  it("writes N/A for nothing and the text itself for what is not a date", () => {
    expect(formatProfileDate(null, false)).toBe("N/A");
    expect(formatProfileDate(undefined, false)).toBe("N/A");
    expect(formatProfileDate("", false)).toBe("N/A");
    expect(formatProfileDate("soon", false)).toBe("soon");
  });
});

describe("formatProfileDate, a moment", () => {
  it("is written in Toronto time with the time of day, as before", () => {
    expect(formatProfileDate("2026-07-10T14:00:00.000Z")).toBe(
      "2026-07-10, 10:00 a.m."
    );
    expect(formatProfileDate("2026-12-01T03:30:00.000Z", true)).toBe(
      "2026-11-30, 10:30 p.m."
    );
  });

  it("writes N/A for nothing and the text itself for what is not a date", () => {
    expect(formatProfileDate(null)).toBe("N/A");
    expect(formatProfileDate("soon")).toBe("soon");
  });
});

describe("the dates in French (R-9b, inbox 120)", () => {
  it("writes a calendar date out in French and a moment on the 24-hour clock, in Toronto time", () => {
    expect(formatProfileDate("1990-01-15", false, "fr")).toBe("15 janv. 1990");
    expect(formatProfileDate("2026-09-01", false, "fr")).toBe("1 sept. 2026");
    expect(formatProfileDate("1990-01-15T00:00:00.000Z", false, "fr")).toBe(
      "15 janv. 1990"
    );
    expect(formatProfileDate("2026-07-10T14:00:00.000Z", true, "fr")).toBe(
      "2026-07-10 10 h 00"
    );
    expect(formatProfileDate("2026-07-10T20:30:00.000Z", true, "fr")).toBe(
      "2026-07-10 16 h 30"
    );
  });

  it("English is as it was whichever way the language is given", () => {
    expect(formatProfileDate("1990-01-15", false, "en")).toBe("1990-01-15");
    expect(formatProfileDate("2026-07-10T14:00:00.000Z", true, "en")).toBe(
      "2026-07-10, 10:00 a.m."
    );
  });

  it("the lists write a moment and a day in the page's language", () => {
    expect(profileMoment("2026-07-10T14:00:00.000Z", "en")).toBe(
      "Jul 10, 2026, 10:00 a.m."
    );
    expect(profileMoment("2026-07-10T14:00:00.000Z", "fr")).toBe(
      "10 juill. 2026, 10 h 00"
    );
    expect(profileDay("2026-12-01", "en")).toBe("Dec 1, 2026");
    expect(profileDay("2026-12-01", "fr")).toBe("1 déc. 2026");
    expect(profileDay(null, "fr", "N/A")).toBe("N/A");
  });
});
