// The position routes' pure helpers (services/position.helpers.ts, position.filters.ts, positionDraft.filters.ts and
// positionDraft.helpers.ts, moved out of routes/positions.ts and routes/positionDrafts.ts by R-8s): every branch, with
// the answers they give now, the odd ones included (marked "odd"; the text filters and the dates changed in R-8b 2c). A case that changes here changes what the list screens ask the
// database or what a saved position or draft stores: stop and ask. The files import nothing that reaches Supabase, so
// no fake values are needed. The filter functions get a recording stand-in for the query and only the calls are read.
import { describe, expect, it } from "vitest";
import {
  camelToSnakeCase,
  isCalendarDate,
  normalizeDateStr,
  subcategoryRow,
  toCamelCaseRow,
} from "../../src/services/position.helpers.js";
import { applyPositionFilters } from "../../src/services/position.filters.js";
import { applyPositionDraftFilters } from "../../src/services/positionDraft.filters.js";
import { cleanDraftPayload } from "../../src/services/positionDraft.helpers.js";

type Call = [string, ...unknown[]];
function fakeQuery() {
  const calls: Call[] = [];
  const query: any = new Proxy(
    {},
    {
      get:
        (_target, name: string) =>
        (...args: unknown[]) => {
          calls.push([name, ...args]);
          return query;
        },
    }
  );
  return { query, calls };
}

const SIBLINGS: Call = [
  "or",
  "is_subcategory.eq.false,is_primary_subcategory.eq.true",
];

describe("camelToSnakeCase", () => {
  it("turns each capital into an underscore and a lower-case letter", () => {
    expect(camelToSnakeCase("startDate")).toBe("start_date");
    expect(camelToSnakeCase("numberOfPositions")).toBe("number_of_positions");
    expect(camelToSnakeCase("projCompDate")).toBe("proj_comp_date");
    expect(camelToSnakeCase("overtimeBillRate")).toBe("overtime_bill_rate");
  });
  it("keeps documentsRequired as documents_required (the special case)", () => {
    expect(camelToSnakeCase("documentsRequired")).toBe("documents_required");
  });
  it("leaves a lower-case word and a snake_case word as they are", () => {
    expect(camelToSnakeCase("title")).toBe("title");
    expect(camelToSnakeCase("start_date")).toBe("start_date");
    expect(camelToSnakeCase("")).toBe("");
  });
  it("always lower-cases the first letter, and never puts an underscore in front of it", () => {
    expect(camelToSnakeCase("Title")).toBe("title");
    expect(camelToSnakeCase("A")).toBe("a");
    expect(camelToSnakeCase("StartDate")).toBe("start_date");
  });
  it("odd: a run of capitals after the second letter gets no underscore between them", () => {
    expect(camelToSnakeCase("myURLValue")).toBe("my_urlvalue");
    expect(camelToSnakeCase("aBC")).toBe("a_bc");
    expect(camelToSnakeCase("ABC")).toBe("a_bc");
  });
  it("odd: a capital in the second place always gets an underscore, even after a capital", () => {
    expect(camelToSnakeCase("aB")).toBe("a_b");
    expect(camelToSnakeCase("AB")).toBe("a_b");
  });
  it("treats a digit as a lower-case letter", () => {
    expect(camelToSnakeCase("line2Item")).toBe("line2_item");
    expect(camelToSnakeCase("a1B")).toBe("a1_b");
  });
});

describe("normalizeDateStr", () => {
  it("answers undefined for nothing", () => {
    expect(normalizeDateStr(undefined)).toBeUndefined();
    expect(normalizeDateStr(null)).toBeUndefined();
    expect(normalizeDateStr("")).toBeUndefined();
  });
  it("keeps the part before the T", () => {
    expect(normalizeDateStr("2026-03-05")).toBe("2026-03-05");
    expect(normalizeDateStr("2026-03-05T10:00:00.000Z")).toBe("2026-03-05");
  });
  it("odd: it checks nothing; any text is cut at the first T", () => {
    expect(normalizeDateStr("garbage")).toBe("garbage");
    expect(normalizeDateStr("2026-06-10 Tue")).toBe("2026-06-10 ");
    expect(normalizeDateStr("T10:00")).toBe("");
  });
});

describe("toCamelCaseRow (R-8b step 6: the one copy of the loop the lists and the draft read had)", () => {
  it("turns _x into X in every key and leaves the values as they are", () => {
    const value = { a_b: 1 };
    expect(
      toCamelCaseRow({
        start_date: "2026-01-01",
        assigned_jobseekers: ["x"],
        nested_value: value,
      })
    ).toEqual({
      startDate: "2026-01-01",
      assignedJobseekers: ["x"],
      nestedValue: value,
    });
    expect(toCamelCaseRow({ n: value }).n).toBe(value);
  });
  it("the leading entries come first, in the order given, and the leading object is not changed", () => {
    const leading = { clientName: "Apex", clientIsInactive: false };
    const row = toCamelCaseRow({ id: "1", position_code: "P1" }, leading);
    expect(Object.keys(row)).toEqual([
      "clientName",
      "clientIsInactive",
      "id",
      "positionCode",
    ]);
    expect(leading).toEqual({ clientName: "Apex", clientIsInactive: false });
  });
  it("odd: only an underscore before a lower-case letter counts; a digit, a capital, a trailing or a double underscore stay", () => {
    expect(toCamelCaseRow({ a_1: 1, b_C: 2, c_: 3, d__e: 4, _f: 5 })).toEqual({
      a_1: 1,
      b_C: 2,
      c_: 3,
      d_E: 4,
      F: 5,
    });
  });
  it("a column of the row wins over a leading entry of the same name (the row is written after)", () => {
    expect(
      toCamelCaseRow({ client_name: "Row" }, { clientName: "Lead" })
    ).toEqual({
      clientName: "Row",
    });
  });
});

describe("subcategoryRow (R-8b step 6: the one copy of what create and update made by hand)", () => {
  const base = {
    title: "Warehouse",
    city: "Toronto",
    payrate_type: "Hourly",
    number_of_positions: 9,
    regular_pay_rate: "1",
    premium_pay_rate: "2",
    markup: "3",
    bill_rate: "4",
  };
  const detail = {
    subcategoryPosition: "Training",
    payrateType: "Daily",
    numberOfPositions: 2,
    regularPayRate: "20",
    premiumPayRate: "",
    markup: "70",
    billRate: "34",
  };
  it("the position's columns, the title with the type, and the type's own rates, group and primary flag", () => {
    expect(subcategoryRow(base, detail, true, "g1")).toEqual({
      title: "Warehouse - Training",
      city: "Toronto",
      is_primary_subcategory: true,
      subcategory_position: "Training",
      subcategory_group_id: "g1",
      payrate_type: "Daily",
      number_of_positions: 2,
      regular_pay_rate: "20",
      premium_pay_rate: "",
      markup: "70",
      bill_rate: "34",
    });
  });
  it("a later row is not primary, a new group has no id yet (null), and the base is not changed", () => {
    const row = subcategoryRow(base, detail, false, null);
    expect(row.is_primary_subcategory).toBe(false);
    expect(row.subcategory_group_id).toBeNull();
    expect(base.title).toBe("Warehouse");
    expect(base.regular_pay_rate).toBe("1");
  });
});

describe("isCalendarDate (R-8b 2b, inbox 132)", () => {
  it("true for a day that exists, leap day included", () => {
    expect(isCalendarDate("2026-03-05")).toBe(true);
    expect(isCalendarDate("2028-02-29")).toBe(true);
    expect(isCalendarDate("2026-12-31")).toBe(true);
  });
  it("false for a day that does not exist, and for text that is not YYYY-MM-DD", () => {
    expect(isCalendarDate("2027-02-30")).toBe(false);
    expect(isCalendarDate("2027-02-29")).toBe(false);
    expect(isCalendarDate("2026-13-01")).toBe(false);
    expect(isCalendarDate("2026-00-10")).toBe(false);
    expect(isCalendarDate("banana")).toBe(false);
    expect(isCalendarDate("")).toBe(false);
    expect(isCalendarDate("2026-3-5")).toBe(false);
    expect(isCalendarDate("2026-03-05 ")).toBe(false);
    expect(isCalendarDate("20260305")).toBe(false);
  });
});

describe("applyPositionFilters", () => {
  it("with no filter: only the sibling rule, which hides the other subcategory rows", () => {
    const { query, calls } = fakeQuery();
    expect(applyPositionFilters(query, {})).toBe(query);
    expect(calls).toEqual([SIBLINGS]);
  });
  it("showAllSiblingsFilter 'true' adds nothing at all; any other value keeps the rule", () => {
    const a = fakeQuery();
    applyPositionFilters(a.query, { showAllSiblingsFilter: "true" });
    expect(a.calls).toEqual([]);
    for (const value of ["false", "", "yes", "True"]) {
      const b = fakeQuery();
      applyPositionFilters(b.query, { showAllSiblingsFilter: value });
      expect(b.calls).toEqual([SIBLINGS]);
    }
  });
  it("search: one or() over the ten columns, with the trimmed term", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      search: "  Fork  ",
      showAllSiblingsFilter: "true",
    });
    const columns = [
      "position_code",
      "position_number",
      "title",
      "city",
      "province",
      "employment_term",
      "employment_type",
      "position_category",
      "experience",
      "client_name",
    ];
    expect(calls).toEqual([
      ["or", columns.map((c) => `${c}.imatch."Fork"`).join(",")],
    ]);
  });
  it("the term is matched as text (R-8b 2c): quoted in the or(), so a comma stays in it, and every character a pattern reads is escaped", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      search: "a,b",
      showAllSiblingsFilter: "true",
    });
    expect(calls).toHaveLength(1);
    expect(calls[0][1]).toContain('position_code.imatch."a,b",position_number');
    const hard = fakeQuery();
    applyPositionFilters(hard.query, {
      search: '100%_(x)*"\\',
      showAllSiblingsFilter: "true",
    });
    expect(hard.calls[0][1]).toContain(
      'position_code.imatch."100%_\\\\(x\\\\)\\\\*\\"\\\\\\\\",'
    );
  });
  it("a search or text filter of only spaces does nothing", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      search: "   ",
      positionIdFilter: " ",
      positionNumberFilter: "\t",
      titleFilter: "  ",
      locationFilter: " ",
      clientFilter: "   ",
      showAllSiblingsFilter: "true",
    });
    expect(calls).toEqual([]);
  });
  it("the column text filters match the trimmed value as text (imatch, a literal pattern)", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      positionIdFilter: " AB-1 ",
      positionNumberFilter: " 7 ",
      titleFilter: " Fork ",
      clientFilter: " Apex ",
      showAllSiblingsFilter: "true",
    });
    expect(calls).toEqual([
      ["filter", "position_code", "imatch", "AB-1"],
      ["filter", "position_number", "imatch", "7"],
      ["filter", "title", "imatch", "Fork"],
      ["filter", "client_name", "imatch", "Apex"],
    ]);
  });
  it("location: one or() over city and province", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      locationFilter: " Ont ",
      showAllSiblingsFilter: "true",
    });
    expect(calls).toEqual([["or", 'city.imatch."Ont",province.imatch."Ont"']]);
  });
  it("the choice filters use eq with the value, and 'all' or nothing skips them", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      employmentTermFilter: "Permanent",
      employmentTypeFilter: "Full-time",
      positionCategoryFilter: "Warehouse",
      experienceFilter: "1-3 years",
      showAllSiblingsFilter: "true",
    });
    expect(calls).toEqual([
      ["eq", "employment_term", "Permanent"],
      ["eq", "employment_type", "Full-time"],
      ["eq", "position_category", "Warehouse"],
      ["eq", "experience", "1-3 years"],
    ]);
    const skipped = fakeQuery();
    applyPositionFilters(skipped.query, {
      employmentTermFilter: "all",
      employmentTypeFilter: "all",
      positionCategoryFilter: "all",
      experienceFilter: "all",
      showOnPortalFilter: "all",
      isSubcategoryFilter: "all",
      showAllSiblingsFilter: "true",
    });
    expect(skipped.calls).toEqual([]);
  });
  it("the choice filters are not trimmed: ' all' is a value", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      experienceFilter: " all",
      showAllSiblingsFilter: "true",
    });
    expect(calls).toEqual([["eq", "experience", " all"]]);
  });
  it("show on portal: 'true' and 'Yes' are true; any other value, 'No' included, is false", () => {
    for (const [value, expected] of [
      ["true", true],
      ["Yes", true],
      ["false", false],
      ["No", false],
      ["yes", false],
      ["1", false],
    ] as const) {
      const { query, calls } = fakeQuery();
      applyPositionFilters(query, {
        showOnPortalFilter: value,
        showAllSiblingsFilter: "true",
      });
      expect(calls, value).toEqual([["eq", "show_on_job_portal", expected]]);
    }
  });
  it("is subcategory: 'true' is true; any other value, even 'yes', is false", () => {
    for (const [value, expected] of [
      ["true", true],
      ["false", false],
      ["yes", false],
    ] as const) {
      const { query, calls } = fakeQuery();
      applyPositionFilters(query, {
        isSubcategoryFilter: value,
        showAllSiblingsFilter: "true",
      });
      expect(calls, value).toEqual([["eq", "is_subcategory", expected]]);
    }
  });
  it("date: the start dates from that day up to, not including, the next day", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      dateFilter: "2026-06-10",
      showAllSiblingsFilter: "true",
    });
    expect(calls).toEqual([
      ["gte", "start_date", "2026-06-10"],
      ["lt", "start_date", "2026-06-11"],
    ]);
    const monthEnd = fakeQuery();
    applyPositionFilters(monthEnd.query, {
      dateFilter: "2026-01-31",
      showAllSiblingsFilter: "true",
    });
    expect(monthEnd.calls).toEqual([
      ["gte", "start_date", "2026-01-31"],
      ["lt", "start_date", "2026-02-01"],
    ]);
  });
  it("a date that is not a date is ignored (R-8b 2c; it threw a RangeError and the list answered with a server error)", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, { dateFilter: "garbage" });
    expect(calls).toEqual([SIBLINGS]);
  });
  it("applies everything in one fixed order", () => {
    const { query, calls } = fakeQuery();
    applyPositionFilters(query, {
      search: "x",
      positionIdFilter: "a",
      positionNumberFilter: "b",
      titleFilter: "c",
      clientFilter: "d",
      locationFilter: "e",
      employmentTermFilter: "f",
      employmentTypeFilter: "g",
      positionCategoryFilter: "h",
      experienceFilter: "i",
      showOnPortalFilter: "true",
      dateFilter: "2026-06-10",
      isSubcategoryFilter: "true",
      showAllSiblingsFilter: "false",
    });
    expect(calls.map((c) => `${c[0]}:${String(c[1]).split(".")[0]}`)).toEqual([
      "or:position_code",
      "filter:position_code",
      "filter:position_number",
      "filter:title",
      "or:city",
      "eq:employment_term",
      "eq:employment_type",
      "eq:position_category",
      "eq:experience",
      "eq:show_on_job_portal",
      "gte:start_date",
      "lt:start_date",
      "filter:client_name",
      "eq:is_subcategory",
      "or:is_subcategory",
    ]);
  });
});

describe("applyPositionDraftFilters", () => {
  it("with no filter: nothing", () => {
    const { query, calls } = fakeQuery();
    expect(applyPositionDraftFilters(query, {})).toBe(query);
    expect(calls).toEqual([]);
  });
  it("search: one or() over title, code, number and client name, trimmed", () => {
    const { query, calls } = fakeQuery();
    applyPositionDraftFilters(query, { search: " Fork " });
    expect(calls).toEqual([
      [
        "or",
        'title.imatch."Fork",position_code.imatch."Fork",position_number.imatch."Fork",client_name.imatch."Fork"',
      ],
    ]);
  });
  it("the text filters match the trimmed value as text (imatch); spaces only do nothing", () => {
    const { query, calls } = fakeQuery();
    applyPositionDraftFilters(query, {
      titleFilter: " T ",
      clientFilter: " C ",
      positionIdFilter: " P ",
      positionCodeFilter: " N ",
    });
    expect(calls).toEqual([
      ["filter", "title", "imatch", "T"],
      ["filter", "client_name", "imatch", "C"],
      ["filter", "position_code", "imatch", "P"],
      ["filter", "position_number", "imatch", "N"],
    ]);
    const blank = fakeQuery();
    applyPositionDraftFilters(blank.query, {
      search: " ",
      titleFilter: " ",
      clientFilter: " ",
      positionIdFilter: " ",
      positionCodeFilter: " ",
    });
    expect(blank.calls).toEqual([]);
  });
  it("odd: positionIdFilter looks in position_code and positionCodeFilter in position_number", () => {
    const { query, calls } = fakeQuery();
    applyPositionDraftFilters(query, { positionIdFilter: "1" });
    expect(calls).toEqual([["filter", "position_code", "imatch", "1"]]);
    const other = fakeQuery();
    applyPositionDraftFilters(other.query, { positionCodeFilter: "1" });
    expect(other.calls).toEqual([["filter", "position_number", "imatch", "1"]]);
  });
  it("the three date filters: from midnight UTC of that day up to the next, as full timestamps", () => {
    const { query, calls } = fakeQuery();
    applyPositionDraftFilters(query, {
      dateFilter: "2026-06-10",
      createdDateFilter: "2026-06-11",
      startDateFilter: "2026-06-12",
    });
    expect(calls).toEqual([
      ["gte", "updated_at", "2026-06-10T00:00:00.000Z"],
      ["lt", "updated_at", "2026-06-11T00:00:00.000Z"],
      ["gte", "created_at", "2026-06-11T00:00:00.000Z"],
      ["lt", "created_at", "2026-06-12T00:00:00.000Z"],
      ["gte", "start_date", "2026-06-12T00:00:00.000Z"],
      ["lt", "start_date", "2026-06-13T00:00:00.000Z"],
    ]);
  });
  it("odd: creatorFilter and updaterFilter are accepted and ignored here (the route filters on them afterwards)", () => {
    const { query, calls } = fakeQuery();
    applyPositionDraftFilters(query, {
      creatorFilter: "nora",
      updaterFilter: "sam",
    });
    expect(calls).toEqual([]);
  });
  it("a date that is not a date is ignored, each of the three (R-8b 2c; it threw a RangeError)", () => {
    const { query, calls } = fakeQuery();
    applyPositionDraftFilters(query, {
      dateFilter: "garbage",
      createdDateFilter: "2026-13-45",
      startDateFilter: "x",
    });
    expect(calls).toEqual([]);
  });
});

describe("cleanDraftPayload", () => {
  it("returns a copy and never changes what it was given", () => {
    const input = { title: "T", startDate: "", isSubcategoryForm: true } as any;
    const out = cleanDraftPayload(input);
    expect(out).not.toBe(input);
    expect(input).toEqual({
      title: "T",
      startDate: "",
      isSubcategoryForm: true,
    });
  });
  it("drops isSubcategoryForm", () => {
    const out = cleanDraftPayload({
      title: "T",
      isSubcategoryForm: true,
    } as any);
    expect("isSubcategoryForm" in out).toBe(false);
    expect(out.title).toBe("T");
  });
  it("an empty start, end or completion date becomes undefined (the key stays)", () => {
    const out = cleanDraftPayload({
      startDate: "",
      endDate: "",
      projCompDate: "",
    });
    expect(out).toEqual({
      startDate: undefined,
      endDate: undefined,
      projCompDate: undefined,
    });
    expect(Object.keys(out).sort()).toEqual([
      "endDate",
      "projCompDate",
      "startDate",
    ]);
  });
  it("a date with a value, a space or null is not touched", () => {
    const out = cleanDraftPayload({
      startDate: "2026-06-10",
      endDate: " ",
      projCompDate: null,
    } as any);
    expect(out).toEqual({
      startDate: "2026-06-10",
      endDate: " ",
      projCompDate: null,
    });
  });
  it("numberOfPositions becomes a number", () => {
    expect(
      cleanDraftPayload({ numberOfPositions: "5" } as any).numberOfPositions
    ).toBe(5);
    expect(cleanDraftPayload({ numberOfPositions: 3 }).numberOfPositions).toBe(
      3
    );
  });
  it("odd: '', null and false become 0, a word becomes NaN", () => {
    expect(
      cleanDraftPayload({ numberOfPositions: "" } as any).numberOfPositions
    ).toBe(0);
    expect(
      cleanDraftPayload({ numberOfPositions: null } as any).numberOfPositions
    ).toBe(0);
    expect(
      cleanDraftPayload({ numberOfPositions: false } as any).numberOfPositions
    ).toBe(0);
    expect(
      cleanDraftPayload({ numberOfPositions: "abc" } as any).numberOfPositions
    ).toBeNaN();
  });
  it("a body without numberOfPositions gets none", () => {
    const out = cleanDraftPayload({ title: "T" });
    expect("numberOfPositions" in out).toBe(false);
  });
  it("keeps every other field, subcategory rows included", () => {
    const rows = [{ subcategoryPosition: "A" }];
    const out = cleanDraftPayload({
      title: "T",
      subcategoryPositionDetails: rows,
    } as any);
    expect((out as any).subcategoryPositionDetails).toBe(rows);
    expect(out.title).toBe("T");
  });
});
