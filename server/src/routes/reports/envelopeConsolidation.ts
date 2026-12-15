const CONSOLIDATED_PAY_CYCLES = [
  "1 Week Hold - Biweekly Pay",
  "2 Week Hold - Biweekly Pay",
];

/** A "SIN and cash" / "SIN and e-Transfer" jobseeker's split rules, carried on their envelope rows. */
export type HybridEnvelopeInfo = {
  cap: number;
  cashDeductionPct: number;
  secondary: "Cash" | "e-Transfer";
  rate: number;
};

export function hybridEnvelopeInfo(jp: any, rate: number): HybridEnvelopeInfo {
  const cap = parseFloat(String(jp.sin_payroll_hours_cap ?? "0"));
  const ded = parseFloat(String(jp.cash_deduction || "0"));
  return {
    cap: Number.isFinite(cap) && cap >= 0 ? cap : 0,
    cashDeductionPct: Number.isFinite(ded) && ded > 0 ? ded : 0,
    secondary:
      String(jp.payment_method || "").trim() === "SIN and cash"
        ? "Cash"
        : "e-Transfer",
    rate,
  };
}

/**
 * Each week of a SIN-and-cash jobseeker is split with the SIN cap of that week. Paid together, the cap
 * applies once to the whole pay (the client's old software: SIN up to the cap, the rest cash; inbox 152),
 * so the SIN hours above the cap move to the cash row, latest week first, at that week's rate; the cash
 * deduction applies to what moves. Totals change only by that deduction.
 */
function rebalanceHybridPay(rows: any[]): any[] {
  const info: HybridEnvelopeInfo | undefined = rows.find(
    (r) => r._hybrid
  )?._hybrid;
  if (!info) return rows;
  const num = (v: unknown) => Number(v) || 0;
  const latestFirst = (a: any, b: any) =>
    String(b.week_ending).localeCompare(String(a.week_ending));
  const sinRows = rows.filter((r) => r.pay_method === "SIN");
  const cashRows = rows.filter((r) => r.pay_method === info.secondary);
  const sinHours = sinRows.reduce((a, r) => a + num(r.hours), 0);
  const regular = sinHours + cashRows.reduce((a, r) => a + num(r.hours), 0);
  let excess = sinHours - Math.min(info.cap, regular);
  if (excess <= 1e-9) return rows;
  const out = rows.map((r) => ({ ...r }));
  const sinLatestFirst = out
    .filter((r) => r.pay_method === "SIN")
    .sort(latestFirst);
  let movedHours = 0;
  let movedPay = 0;
  for (const r of sinLatestFirst) {
    if (excess <= 1e-9) break;
    const m = Math.min(excess, num(r.hours));
    const rate = r._hybrid?.rate ?? info.rate;
    r.hours = num(r.hours) - m;
    r.total_amount = num(r.total_amount) - m * rate;
    r.line_amount = num(r.line_amount) - m * rate;
    movedHours += m;
    movedPay += m * rate;
    excess -= m;
  }
  const cashPay = movedPay * (1 - info.cashDeductionPct / 100);
  const target = out
    .filter((r) => r.pay_method === info.secondary)
    .sort(latestFirst)[0];
  if (target) {
    target.hours = num(target.hours) + movedHours;
    target.total_amount = num(target.total_amount) + cashPay;
    target.line_amount = num(target.line_amount) + cashPay;
  } else {
    out.push({
      ...sinLatestFirst[0],
      pay_method: info.secondary,
      hours: movedHours,
      overtime_hours: 0,
      total_amount: cashPay,
      line_amount: cashPay,
      hst_gst: 0,
      tax_rate: "0.00",
    });
  }
  return out;
}

/**
 * For "1 Week Hold - Biweekly Pay" and "2 Week Hold - Biweekly Pay" clients, the selected
 * weeks are paid together (the client's request, 2026-11-03), so collapse the rows of a jobseeker
 * (per client) into ONE row: hours/amounts/tax are summed; pay methods, positions and rates are
 * listed once each. A SIN-and-cash jobseeker keeps a SIN row and a cash (or e-Transfer) row, with the
 * SIN cap applied once to the pay (rebalanceHybridPay). All other pay cycles are returned untouched.
 */
export function consolidateBiweeklyEnvelopeRows(items: any[]): any[] {
  const round2 = (n: number) =>
    (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2);
  const trimNum = (n: number) =>
    String(Math.round((n + Number.EPSILON) * 100) / 100);
  const uniqJoin = (values: unknown[], splitCommas = false): string => {
    const out: string[] = [];
    for (const v of values) {
      const parts = splitCommas
        ? String(v ?? "").split(",")
        : [String(v ?? "")];
      for (const part of parts) {
        const t = part.trim();
        if (t && !out.includes(t)) out.push(t);
      }
    }
    return out.join(", ");
  };

  const result: any[] = [];
  const groups = new Map<string, any[]>();

  for (const item of items) {
    if (!CONSOLIDATED_PAY_CYCLES.includes(item.pay_cycle)) {
      result.push(withoutHybrid(item));
      continue;
    }
    const key = `${item.client_name}|${item.jobseeker_id}`;
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      const created = [item];
      groups.set(key, created);
      // placeholder keeps the original ordering of the report
      result.push(created);
    }
  }

  return result.flatMap((entry) => {
    if (!Array.isArray(entry)) return [entry];
    const rows = rebalanceHybridPay(entry);
    if (!rows.some((r) => r._hybrid)) return [mergeRows(rows)];
    // a SIN-and-cash jobseeker: one row per pay method, in the order they first appear
    const methods = [...new Set(rows.map((r) => String(r.pay_method)))];
    return methods
      .map((m) => mergeRows(rows.filter((r) => String(r.pay_method) === m)))
      .filter((r) => Number(r.hours) > 0 || Number(r.total_amount) !== 0);
  });

  function mergeRows(rows: any[]): any {
    if (rows.length === 1) return formatRow(withoutHybrid(rows[0]));

    const sum = (field: string) =>
      rows.reduce((acc, r) => acc + (Number(r[field]) || 0), 0);
    const lineAmount = sum("line_amount");
    const hstGst = sum("hst_gst");
    const latest = (field: string) =>
      rows
        .map((r) => String(r[field] || ""))
        .filter(Boolean)
        .sort()
        .pop() || "";

    return {
      ...withoutHybrid(rows[0]),
      week_ending: latest("week_ending"),
      payment_due_date: latest("payment_due_date"),
      invoice_date: latest("invoice_date"),
      invoice_number: uniqJoin(rows.map((r) => r.invoice_number)),
      pay_method: uniqJoin(rows.map((r) => r.pay_method)),
      position_category: uniqJoin(
        rows.map((r) => r.position_category),
        true
      ),
      position_name: uniqJoin(rows.map((r) => r.position_name)),
      hours: trimNum(sum("hours")),
      overtime_hours: trimNum(sum("overtime_hours")),
      regular_pay_rate: uniqJoin(
        rows.map((r) => r.regular_pay_rate),
        true
      ),
      premium_pay_rate: uniqJoin(
        rows.map((r) => r.premium_pay_rate),
        true
      ),
      overtime_pay_rate: uniqJoin(
        rows.map((r) => r.overtime_pay_rate),
        true
      ),
      total_amount: round2(sum("total_amount")),
      hst_gst: round2(hstGst),
      line_amount: round2(lineAmount),
      tax_rate:
        lineAmount > 0 && hstGst > 0
          ? ((hstGst / lineAmount) * 100).toFixed(2)
          : "0.00",
    };
  }
}

/** The rows' split rules are internal: never part of the report. */
function withoutHybrid(item: any): any {
  if (!item || !("_hybrid" in item)) return item;
  const { _hybrid, ...rest } = item;
  return rest;
}

/** A row the rebalance changed holds numbers: write them as the report does (hours trimmed, money 2 decimals). */
function formatRow(row: any): any {
  if (typeof row.hours !== "number" && typeof row.total_amount !== "number")
    return row;
  const round2 = (n: number) =>
    (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2);
  return {
    ...row,
    hours: String(Math.round((Number(row.hours) + Number.EPSILON) * 100) / 100),
    overtime_hours: String(Number(row.overtime_hours) || 0),
    total_amount: round2(Number(row.total_amount) || 0),
    line_amount: round2(Number(row.line_amount) || 0),
    hst_gst: round2(Number(row.hst_gst) || 0),
  };
}
