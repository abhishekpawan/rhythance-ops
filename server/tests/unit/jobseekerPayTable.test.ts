import { describe, expect, it } from "vitest";
import {
  PAY_TABLE_TIMESHEET_COLUMNS,
  parseLimit,
  parsePage,
  positionIdsOf,
  positionTitleFor,
  toPayTableRow,
  toPayTableRows,
  type PayTableTimesheet,
} from "../../src/services/jobseekerPayTable.js";
import { summarizePayroll } from "../../src/services/jobseekerPayroll.js";

const TITLES = new Map<string, string | null>([
  ["p1", "Warehouse Associate"],
  ["p2", "Forklift Operator"],
  ["p-empty", ""],
]);

const timesheet = (
  overrides: Partial<PayTableTimesheet> = {}
): PayTableTimesheet => ({
  id: "t1",
  week_end_date: "2026-11-07",
  position_id: "p1",
  total_regular_hours: 40,
  total_overtime_hours: 0,
  regular_pay_rate: 20,
  premium_pay_rate: 0,
  overtime_pay_rate: 30,
  bonus_amount: 0,
  is_bulk: false,
  bulk_breakdown: null,
  ...overrides,
});

describe("toPayTableRow, single position", () => {
  it("shows the date, the position title, the hours and the gross pay", () => {
    expect(toPayTableRow(timesheet(), TITLES)).toEqual({
      id: "t1",
      weekEndDate: "2026-11-07",
      positionTitle: "Warehouse Associate",
      hours: 40,
      grossPay: 800,
    });
  });

  it("hours are regular + overtime; gross is regular + overtime pay (worked out by hand)", () => {
    // 40 x 20 + 10 x 30 = 1100 over 50 hours
    const row = toPayTableRow(
      timesheet({ total_overtime_hours: 10, position_id: "p2" }),
      TITLES
    );
    expect(row.hours).toBe(50);
    expect(row.grossPay).toBe(1100);
    expect(row.positionTitle).toBe("Forklift Operator");
  });

  it("the premium rate is part of the regular pay and the bonus is added", () => {
    // 40 x (20 + 2.5) + 50 bonus = 950
    const row = toPayTableRow(
      timesheet({ premium_pay_rate: 2.5, bonus_amount: 50 }),
      TITLES
    );
    expect(row.grossPay).toBe(950);
    expect(row.hours).toBe(40);
  });

  it("rounds hours and gross pay to 2 decimals", () => {
    // hours 7.333 -> 7.33; pay 7.333 x 20.12 = 147.53996 -> 147.54
    const row = toPayTableRow(
      timesheet({ total_regular_hours: 7.333, regular_pay_rate: 20.12 }),
      TITLES
    );
    expect(row.hours).toBe(7.33);
    expect(row.grossPay).toBe(147.54);
    // numbers that arrive as text from the database: 12.5 x 17.5 = 218.75, + 0.25 bonus
    const text = toPayTableRow(
      timesheet({
        total_regular_hours: "12.5",
        regular_pay_rate: "17.5",
        bonus_amount: "0.25",
      }),
      TITLES
    );
    expect(text.hours).toBe(12.5);
    expect(text.grossPay).toBe(219);
  });

  it("the date is the day only", () => {
    expect(
      toPayTableRow(
        timesheet({ week_end_date: "2026-11-07T00:00:00Z" }),
        TITLES
      ).weekEndDate
    ).toBe("2026-11-07");
  });
});

describe("positionTitleFor", () => {
  it("a position with no title, an unknown position and no position are null", () => {
    expect(
      positionTitleFor(timesheet({ position_id: "p-empty" }), TITLES)
    ).toBe(null);
    expect(positionTitleFor(timesheet({ position_id: "gone" }), TITLES)).toBe(
      null
    );
    expect(positionTitleFor(timesheet({ position_id: null }), TITLES)).toBe(
      null
    );
  });

  it("a bulk timesheet lists the unique titles of its breakdown, joined with a comma", () => {
    const row = timesheet({
      is_bulk: true,
      position_id: "p1",
      total_regular_hours: 30,
      bulk_breakdown: [
        { position_id: "p1", regular_hours: 10, regular_pay_rate: 20 },
        { position_id: "p2", regular_hours: 20, regular_pay_rate: 25 },
        { position_id: "p1", regular_hours: 0, regular_pay_rate: 20 },
      ],
    });
    expect(positionTitleFor(row, TITLES)).toBe(
      "Warehouse Associate, Forklift Operator"
    );
    // 10 x 20 + 20 x 25 = 700 over 30 hours (the breakdown adds up)
    const out = toPayTableRow(row, TITLES);
    expect(out.hours).toBe(30);
    expect(out.grossPay).toBe(700);
  });

  it("a breakdown entry whose position is gone keeps the title saved in it", () => {
    const row = timesheet({
      is_bulk: true,
      bulk_breakdown: [
        { position_id: "gone", position_title: "Saved Title" },
        { position_id: "p2" },
      ],
    });
    expect(positionTitleFor(row, TITLES)).toBe(
      "Saved Title, Forklift Operator"
    );
  });

  it("a stale breakdown still gives the titles, with hours and gross from the timesheet's own totals", () => {
    // breakdown says 1.5 h but the timesheet was edited to 3 h: 3 x 20 = 60
    const row = timesheet({
      is_bulk: true,
      total_regular_hours: 3,
      bulk_breakdown: [
        { position_id: "p2", regular_hours: 1.5, regular_pay_rate: 40 },
      ],
    });
    const out = toPayTableRow(row, TITLES);
    expect(out.positionTitle).toBe("Forklift Operator");
    expect(out.hours).toBe(3);
    expect(out.grossPay).toBe(60);
  });

  it("a bulk timesheet with no usable breakdown falls back to its own position, then to null", () => {
    expect(
      positionTitleFor(timesheet({ is_bulk: true, bulk_breakdown: [] }), TITLES)
    ).toBe("Warehouse Associate");
    expect(
      positionTitleFor(
        timesheet({ is_bulk: true, bulk_breakdown: [{ position_id: "gone" }] }),
        TITLES
      )
    ).toBe("Warehouse Associate");
    expect(
      positionTitleFor(
        timesheet({
          is_bulk: true,
          position_id: null,
          bulk_breakdown: [{ position_id: "gone" }],
        }),
        TITLES
      )
    ).toBe(null);
  });

  it("a breakdown is ignored on a timesheet that is not bulk", () => {
    const row = timesheet({
      is_bulk: false,
      bulk_breakdown: [{ position_id: "p2" }],
    });
    expect(positionTitleFor(row, TITLES)).toBe("Warehouse Associate");
  });
});

describe("positionIdsOf", () => {
  it("collects the own and the breakdown position ids once", () => {
    const ids = positionIdsOf([
      timesheet({ position_id: "p1" }),
      timesheet({
        is_bulk: true,
        position_id: "p1",
        bulk_breakdown: [{ position_id: "p2" }, { position_id: "p1" }, {}],
      }),
      timesheet({ position_id: null }),
    ]);
    expect(ids.sort()).toEqual(["p1", "p2"]);
  });
});

describe("what a row can show", () => {
  it("has exactly the five keys, however much the database row holds", () => {
    const wide = {
      ...timesheet({ bonus_amount: 25 }),
      regular_bill_rate: 35,
      overtime_bill_rate: 52.5,
      total_client_bill: 1400,
      total_jobseeker_pay: 800,
      deduction_amount: 10,
      tax_amount: 5,
      invoice_number: "900001",
      client_name: "Northwind Test Staffing Client",
      notes: "private",
    } as PayTableTimesheet;
    const row = toPayTableRow(wide, TITLES);
    expect(Object.keys(row).sort()).toEqual(
      ["grossPay", "hours", "id", "positionTitle", "weekEndDate"].sort()
    );
    const text = JSON.stringify(row);
    for (const secret of ["35", "1400", "Northwind", "900001", "private"]) {
      expect(text).not.toContain(secret);
    }
  });

  it("the columns the route selects hold no rate, bill, invoice, client or deduction column of the markup side", () => {
    const columns = PAY_TABLE_TIMESHEET_COLUMNS.split(",").map((c) => c.trim());
    expect(columns).toEqual([
      "id",
      "week_end_date",
      "total_regular_hours",
      "total_overtime_hours",
      "regular_pay_rate",
      "premium_pay_rate",
      "overtime_pay_rate",
      "bonus_amount",
      "is_bulk",
      "bulk_breakdown",
      "position_id",
    ]);
    expect(PAY_TABLE_TIMESHEET_COLUMNS).not.toMatch(
      /bill|client|invoice|deduction|total_jobseeker_pay|\*/
    );
  });

  it("the rows add up to the dashboard's Gross Amount and Total No. Hours", () => {
    const sheets = [
      timesheet({
        id: "a",
        total_regular_hours: 7.333,
        regular_pay_rate: 20.115,
      }),
      timesheet({ id: "b", total_overtime_hours: 10, bonus_amount: 12.34 }),
      timesheet({
        id: "c",
        is_bulk: true,
        total_regular_hours: 30,
        bulk_breakdown: [
          { position_id: "p1", regular_hours: 10, regular_pay_rate: 20 },
          { position_id: "p2", regular_hours: 20, regular_pay_rate: 25.55 },
        ],
      }),
    ];
    const rows = toPayTableRows(sheets, TITLES);
    const summary = summarizePayroll(sheets);
    const cents = (n: number) => Math.round(n * 100);
    // each row is rounded on its own, the card rounds the total once: they agree to within a cent per row
    expect(
      Math.abs(
        cents(rows.reduce((s, r) => s + r.grossPay, 0)) -
          cents(summary.grossAmount)
      )
    ).toBeLessThanOrEqual(rows.length);
    expect(
      Math.abs(
        cents(rows.reduce((s, r) => s + r.hours, 0)) - cents(summary.totalHours)
      )
    ).toBeLessThanOrEqual(rows.length);
  });
});

describe("parsePage and parseLimit", () => {
  it("page: a whole number of 1 or more, else 1", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("1")).toBe(1);
    expect(parsePage("3")).toBe(3);
    expect(parsePage(" 4 ")).toBe(4);
    for (const bad of [
      "0",
      "-2",
      "1.5",
      "abc",
      "",
      "2x",
      "1e3",
      ["1", "2"],
      {},
    ]) {
      expect(parsePage(bad), JSON.stringify(bad)).toBe(1);
    }
    expect(parsePage("99999999999999999999")).toBe(1);
  });

  it("limit: default 10, at most 50, a whole number of 1 or more", () => {
    expect(parseLimit(undefined)).toBe(10);
    expect(parseLimit("1")).toBe(1);
    expect(parseLimit("25")).toBe(25);
    expect(parseLimit("50")).toBe(50);
    expect(parseLimit("51")).toBe(50);
    expect(parseLimit("1000")).toBe(50);
    for (const bad of ["0", "-5", "2.5", "ten", "", ["5", "6"], {}]) {
      expect(parseLimit(bad), JSON.stringify(bad)).toBe(10);
    }
  });
});
