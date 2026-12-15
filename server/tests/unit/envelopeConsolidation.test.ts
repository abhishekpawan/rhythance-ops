import { describe, expect, it } from "vitest";
import { buildEnvelopeItemsForRow } from "../../src/routes/reports/envelopeItems";
import { consolidateBiweeklyEnvelopeRows } from "../../src/routes/reports/envelopeConsolidation";

// Envelope rows of a "SIN and cash" jobseeker on a biweekly client (inbox 152). The two weeks are paid together
// (the client's request of 2026-11-03), and the SIN cap applies once to that pay, as in the client's old software:
// SIN up to the cap, the rest cash, as two rows. Expected values are worked out by hand from the weeks below.

const BIWEEKLY = "2 Week Hold - Biweekly Pay";
const client = (payCycle = BIWEEKLY) => ({
  company_name: "Example Logistics",
  pay_cycle: payCycle,
  currency: "CAD",
  last_activity_at: null,
  created_at: "2026-01-01",
});
const position = { title: "G Class Driver", position_number: "EX001" };
const jobseeker = (
  paymentMethod: string,
  cap = "30.00",
  cashDeduction = "0"
) => ({
  employee_id: "EX000001",
  first_name: "Sam",
  last_name: "Example",
  payment_method: paymentMethod,
  sin_payroll_hours_cap: cap,
  cash_deduction: cashDeduction,
  last_activity_at: null,
  created_at: "2026-01-01",
});
const week = (weekEnd: string, hours: number, bonus = 0) => ({
  week_end_date: weekEnd,
  total_regular_hours: String(hours),
  total_overtime_hours: "0",
  regular_pay_rate: "18.50",
  overtime_pay_rate: "0",
  bonus_amount: String(bonus),
  deduction_amount: "0",
  total_jobseeker_pay: String(hours * 18.5 + bonus),
  tax_amount: "0",
  pay_split_segment: "single",
  line_payment_method: null,
  is_bulk: false,
});

function envelope(jp: any, weeks: any[], payCycle = BIWEEKLY) {
  const items = weeks.flatMap((row) =>
    buildEnvelopeItemsForRow(
      row,
      jp,
      client(payCycle),
      position,
      [],
      {},
      null,
      null
    )
  );
  return consolidateBiweeklyEnvelopeRows(items);
}
const brief = (rows: any[]) =>
  rows.map((r) => ({
    pay_method: r.pay_method,
    hours: r.hours,
    total_amount: r.total_amount,
    line_amount: r.line_amount,
  }));

describe("biweekly envelope rows of a SIN-and-cash jobseeker", () => {
  // Weeks of 48.42 h and 51.08 h at $18.50, a $19.98 bonus in the second week, SIN cap 30 h:
  // 99.5 h in all; SIN 30 h = $555.00 + $19.98 bonus = $574.98; cash 69.5 h = $1,285.75; total $1,860.73.
  it("one SIN row up to the cap and one cash row for the rest, the total unchanged", () => {
    const rows = envelope(jobseeker("SIN and cash"), [
      week("2026-11-21", 48.42),
      week("2026-11-28", 51.08, 19.98),
    ]);
    expect(brief(rows)).toEqual([
      {
        pay_method: "SIN",
        hours: "30",
        total_amount: "574.98",
        line_amount: "574.98",
      },
      {
        pay_method: "Cash",
        hours: "69.5",
        total_amount: "1285.75",
        line_amount: "1285.75",
      },
    ]);
    expect(rows.every((r) => !("_hybrid" in r))).toBe(true);
  });

  // Same weeks, 10% cash deduction: cash per week $340.77 -> $306.69 and $389.98 -> $350.98; the 30 SIN hours
  // that move to cash ($555.00) -> $499.50. Cash $1,157.17; SIN $574.98 as above.
  it("the cash deduction applies to the hours that move to cash", () => {
    const rows = envelope(jobseeker("SIN and cash", "30.00", "10"), [
      week("2026-11-21", 48.42),
      week("2026-11-28", 51.08, 19.98),
    ]);
    expect(brief(rows)).toEqual([
      {
        pay_method: "SIN",
        hours: "30",
        total_amount: "574.98",
        line_amount: "574.98",
      },
      {
        pay_method: "Cash",
        hours: "69.5",
        total_amount: "1157.17",
        line_amount: "1157.17",
      },
    ]);
  });

  // 10 h + 12 h = 22 h, under the 30 h cap: all SIN, no cash row ($407.00).
  it("under the cap across the two weeks: one SIN row", () => {
    const rows = envelope(jobseeker("SIN and cash"), [
      week("2026-11-21", 10),
      week("2026-11-28", 12),
    ]);
    expect(brief(rows)).toEqual([
      {
        pay_method: "SIN",
        hours: "22",
        total_amount: "407.00",
        line_amount: "407.00",
      },
    ]);
  });

  it("SIN and e-Transfer: the second row is e-Transfer", () => {
    const rows = envelope(jobseeker("SIN and e-Transfer"), [
      week("2026-11-21", 40),
      week("2026-11-28", 40),
    ]);
    // 80 h: SIN 30 h = $555.00, e-Transfer 50 h = $925.00
    expect(brief(rows)).toEqual([
      {
        pay_method: "SIN",
        hours: "30",
        total_amount: "555.00",
        line_amount: "555.00",
      },
      {
        pay_method: "e-Transfer",
        hours: "50",
        total_amount: "925.00",
        line_amount: "925.00",
      },
    ]);
  });

  it("a weekly pay cycle is not merged: each week keeps its own SIN and cash rows", () => {
    const rows = envelope(
      jobseeker("SIN and cash"),
      [week("2026-11-21", 40), week("2026-11-28", 40)],
      "Weekly"
    );
    expect(brief(rows)).toEqual([
      {
        pay_method: "SIN",
        hours: "30",
        total_amount: "555.00",
        line_amount: "555.00",
      },
      {
        pay_method: "Cash",
        hours: "10",
        total_amount: "185.00",
        line_amount: "185.00",
      },
      {
        pay_method: "SIN",
        hours: "30",
        total_amount: "555.00",
        line_amount: "555.00",
      },
      {
        pay_method: "Cash",
        hours: "10",
        total_amount: "185.00",
        line_amount: "185.00",
      },
    ]);
    expect(rows.every((r) => !("_hybrid" in r))).toBe(true);
  });

  it("a jobseeker paid one way: one merged row, as before", () => {
    const rows = envelope(jobseeker("Cash"), [
      week("2026-11-21", 40),
      week("2026-11-28", 20),
    ]);
    expect(brief(rows)).toEqual([
      {
        pay_method: "Cash",
        hours: "60",
        total_amount: "1110.00",
        line_amount: "1110.00",
      },
    ]);
  });
});
